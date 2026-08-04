import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { logger } from '../utils/logger';
import type {
  DashboardStatsResponse,
  GetDashboardStatsQuery,
  GetRecentMovementsQuery,
} from '../models/dashboard.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

function resolvePeriodStart(period: string): Date {
  const now = new Date();

  switch (period) {
    case 'today':
      return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    case 'month':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case 'week':
    default:
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
}

export const getDashboardStats = catchAsync(async (req, res) => {
  const query = req.query as unknown as GetDashboardStatsQuery;
  const period = query.period ?? 'week';
  const dateFilter = resolvePeriodStart(period);

  const [
    totalProducts,
    stockAgg,
    outOfStockCount,
    stockData,
    inboundAgg,
    outboundAgg,
    topMovementRows,
    categoryRows,
  ] = await Promise.all([
    prisma.products.count(),
    prisma.products.aggregate({ _sum: { stock: true } }),
    prisma.products.count({ where: { stock: 0 } }),
    prisma.products.findMany({ select: { stock: true, minimumStock: true } }),
    prisma.stock_Movements.aggregate({
      where: { type: 'INBOUND', createdAt: { gte: dateFilter } },
      _sum: { quantity: true },
    }),
    prisma.stock_Movements.aggregate({
      where: { type: 'OUTBOUND', createdAt: { gte: dateFilter } },
      _sum: { quantity: true },
    }),
    prisma.stock_Movements.groupBy({
      by: ['productId'],
      where: { createdAt: { gte: dateFilter } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),
    prisma.products.groupBy({
      by: ['categoryId'],
      _count: { _all: true },
      _sum: { stock: true },
    }),
  ]);

  const lowStockCount = stockData.filter((product) => product.stock < product.minimumStock).length;

  const totalInbound = inboundAgg._sum.quantity ?? 0;
  const totalOutbound = outboundAgg._sum.quantity ?? 0;

  const topProductIds = topMovementRows.map((row) => row.productId);
  const topProducts = topProductIds.length
    ? await prisma.products.findMany({
        where: { id: { in: topProductIds } },
        select: { id: true, name: true, sku: true },
      })
    : [];

  const topMovementMap = new Map(
    topMovementRows.map((row) => [row.productId, row._sum.quantity ?? 0]),
  );

  const categoryIds = categoryRows.map((row) => row.categoryId);
  const categories = categoryIds.length
    ? await prisma.categories.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, name: true },
      })
    : [];
  const categoryNameMap = new Map(categories.map((category) => [category.id, category.name]));

  const data: DashboardStatsResponse = {
    overview: {
      totalProducts,
      totalStock: stockAgg._sum.stock ?? 0,
      lowStockCount,
      outOfStockCount,
    },
    movements: {
      totalInbound,
      totalOutbound,
      netMovement: totalInbound - totalOutbound,
    },
    topProducts: topProducts.map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      totalMovement: topMovementMap.get(product.id) ?? 0,
    })),
    categoryDistribution: categoryRows.map((row) => ({
      categoryName: categoryNameMap.get(row.categoryId) ?? 'Unknown',
      productCount: row._count._all,
      totalStock: row._sum.stock ?? 0,
    })),
  };

  logger.info(
    {
      event: 'DASHBOARD_STATS_FETCHED',
      period,
      totalProducts,
      lowStockCount,
      totalInbound,
      totalOutbound,
    },
    'Statistik dashboard berhasil diambil',
  );

  res.status(200).json({
    success: true,
    message: 'Statistik dashboard berhasil diambil',
    data,
  });
});

export const getRecentMovements = catchAsync(async (req, res) => {
  const query = req.query as unknown as GetRecentMovementsQuery;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;

  const [data, total] = await Promise.all([
    prisma.stock_Movements.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: (page - 1) * limit,
      include: {
        product: { select: { id: true, name: true, sku: true } },
        user: { select: { id: true, name: true } },
      },
    }),
    prisma.stock_Movements.count(),
  ]);

  const totalPages = Math.ceil(total / limit);

  logger.info(
    { event: 'RECENT_MOVEMENTS_FETCHED', page, limit, total },
    'Movement terbaru berhasil diambil',
  );

  res.status(200).json({
    success: true,
    message: 'Movement terbaru berhasil diambil',
    data,
    pagination: { page, limit, total, totalPages },
  });
});
