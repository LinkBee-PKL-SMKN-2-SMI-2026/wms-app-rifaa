import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';
import { logActivity } from '../services/activity-log.service';
import type { AuthRequest } from '../models/auth.model';
import type {
  CreateInboundRequest,
  CreateOutboundRequest,
  GetMovementHistoryQuery,
} from '../models/stock-movement.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createInbound = catchAsync(async (req, res) => {
  const { productId, quantity, notes } = req.body as CreateInboundRequest;
  const { userId } = (req as AuthRequest).user!;

  const product = await prisma.products.findUnique({ where: { id: productId } });
  if (!product) {
    throw new AppError(`Produk dengan ID ${productId} tidak ditemukan`, 404);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedProduct = await tx.products.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });

    const movement = await tx.stock_Movements.create({
      data: {
        type: 'INBOUND',
        quantity,
        notes,
        userId,
        productId,
      },
    });

    return { movement, updatedProduct };
  });

  logger.info(
    { event: 'INBOUND_CREATED', id: result.movement.id, productId, quantity, userId },
    `Barang masuk ${quantity} untuk produk ${product.name} berhasil dicatat`,
  );

  await logActivity({
    userId,
    action: 'CREATE',
    entity: 'Stock_Movements',
    entityId: result.movement.id,
    detail: { type: 'INBOUND', productId, quantity },
  });

  res.status(201).json({
    success: true,
    message: 'Barang masuk berhasil dicatat',
    data: result,
  });
});

export const createOutbound = catchAsync(async (req, res) => {
  const { productId, quantity, notes } = req.body as CreateOutboundRequest;
  const { userId } = (req as AuthRequest).user!;

  const product = await prisma.products.findUnique({ where: { id: productId } });
  if (!product) {
    throw new AppError(`Produk dengan ID ${productId} tidak ditemukan`, 404);
  }

  if (product.stock < quantity) {
    throw new AppError('Stok tidak mencukupi', 400);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedProduct = await tx.products.update({
      where: { id: productId },
      data: { stock: { decrement: quantity } },
    });

    const movement = await tx.stock_Movements.create({
      data: {
        type: 'OUTBOUND',
        quantity,
        notes,
        userId,
        productId,
      },
    });

    return { movement, updatedProduct };
  });

  logger.info(
    { event: 'OUTBOUND_CREATED', id: result.movement.id, productId, quantity, userId },
    `Barang keluar ${quantity} untuk produk ${product.name} berhasil dicatat`,
  );

  await logActivity({
    userId,
    action: 'CREATE',
    entity: 'Stock_Movements',
    entityId: result.movement.id,
    detail: { type: 'OUTBOUND', productId, quantity },
  });

  res.status(201).json({
    success: true,
    message: 'Barang keluar berhasil dicatat',
    data: result,
  });
});

export const getMovementHistory = catchAsync(async (req, res) => {
  const query = req.query as unknown as GetMovementHistoryQuery;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const { productId, type, startDate, endDate } = query;

  const where: Record<string, unknown> = {};

  if (productId) {
    where.productId = productId;
  }

  if (type) {
    where.type = type;
  }

  const createdAtFilter: Record<string, Date> = {};

  if (startDate) {
    const parsed = new Date(startDate);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Format startDate tidak valid', 400);
    }
    createdAtFilter.gte = parsed;
  }

  if (endDate) {
    const parsed = new Date(endDate);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Format endDate tidak valid', 400);
    }
    createdAtFilter.lte = parsed;
  }

  if (createdAtFilter.gte || createdAtFilter.lte) {
    where.createdAt = createdAtFilter;
  }

  const [data, total] = await Promise.all([
    prisma.stock_Movements.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        product: { select: { id: true, name: true, sku: true } },
        user: { select: { id: true, name: true } },
      },
    }),
    prisma.stock_Movements.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  logger.info(
    {
      event: 'MOVEMENTS_FETCHED',
      page,
      limit,
      total,
      productId: productId ?? null,
      type: type ?? null,
    },
    'Berhasil mengambil riwayat stock movement',
  );

  res.status(200).json({
    success: true,
    message: 'Riwayat stock movement berhasil diambil',
    data,
    pagination: { page, limit, total, totalPages },
  });
});
