import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';
import type { SummaryResponse, LowStockProduct } from '../models/reporting.dto';
import type { GetSummaryQuery, GetLowStockQuery } from '../models/reporting.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function resolveDayRange(date?: string): { startOfDay: Date; endOfDay: Date } {
  if (date) {
    if (!DATE_REGEX.test(date)) {
      throw new AppError('Format tanggal tidak valid, gunakan YYYY-MM-DD', 400);
    }

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Format tanggal tidak valid, gunakan YYYY-MM-DD', 400);
    }

    return {
      startOfDay: parsed,
      endOfDay: new Date(parsed.getTime() + 24 * 60 * 60 * 1000 - 1),
    };
  }

  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  return {
    startOfDay,
    endOfDay: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1),
  };
}

export const getSummary = catchAsync(async (req, res) => {
  const { date } = req.query as unknown as GetSummaryQuery;
  const { startOfDay, endOfDay } = resolveDayRange(date);

  const [totalProducts, totalCategories, totalLocations, totalUsers, inboundToday, outboundToday] =
    await Promise.all([
      prisma.products.count(),
      prisma.categories.count(),
      prisma.locations.count(),
      prisma.users.count(),
      prisma.stock_Movements.aggregate({
        where: {
          type: 'INBOUND',
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        _sum: { quantity: true },
      }),
      prisma.stock_Movements.aggregate({
        where: {
          type: 'OUTBOUND',
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        _sum: { quantity: true },
      }),
    ]);

  const data: SummaryResponse = {
    totalProducts,
    totalCategories,
    totalLocations,
    totalStockInboundToday: inboundToday._sum.quantity ?? 0,
    totalStockOutboundToday: outboundToday._sum.quantity ?? 0,
    totalUsers,
  };

  logger.info(
    { event: 'REPORT_SUMMARY_FETCHED', date: date ?? 'today', ...data },
    'Rekap gudang berhasil diambil',
  );

  res.status(200).json({
    success: true,
    message: 'Rekap gudang berhasil diambil',
    data,
  });
});

export const getLowStock = catchAsync(async (req, res) => {
  const query = req.query as unknown as GetLowStockQuery;
  const threshold = Number(query.threshold) || 10;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;

  const where = {
    stock: { lt: threshold },
    isActive: true,
  };

  const [data, total] = await Promise.all([
    prisma.products.findMany({
      where,
      include: {
        category: { select: { name: true } },
        location: { select: { name: true } },
      },
      orderBy: { stock: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.products.count({ where }),
  ]);

  const products: LowStockProduct[] = data.map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku,
    stock: product.stock,
    minimumStock: product.minimumStock,
    categoryName: product.category.name,
    locationName: product.location.name,
  }));

  const totalPages = Math.ceil(total / limit);

  logger.info(
    { event: 'REPORT_LOW_STOCK_FETCHED', threshold, page, limit, total },
    'Daftar produk stok rendah berhasil diambil',
  );

  res.status(200).json({
    success: true,
    message: 'Daftar produk stok rendah berhasil diambil',
    data: products,
    pagination: { page, limit, total, totalPages },
  });
});
