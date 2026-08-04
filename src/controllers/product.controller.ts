import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';
import { logActivity } from '../services/activity-log.service';
import type { AuthRequest } from '../models/auth.model';
import type {
  CreateProductRequest,
  GetAllProductQuery,
  GetProductByIdParams,
  UpdateProductRequest,
  UpdateProductParams,
  DeleteProductParams,
} from '../models/product.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createProduct = catchAsync(async (req, res) => {
  const { name, sku, description, stock, minimumStock, categoryId, locationId } =
    req.body as CreateProductRequest;
  const userId = (req as AuthRequest).user?.userId;

  const isExist = await prisma.products.findUnique({ where: { sku } });
  if (isExist) {
    throw new AppError(`Produk dengan SKU ${sku} sudah ada`, 409);
  }

  const [category, location] = await Promise.all([
    prisma.categories.findUnique({ where: { id: categoryId } }),
    prisma.locations.findUnique({ where: { id: locationId } }),
  ]);

  if (!category) {
    throw new AppError('Kategori tidak ditemukan', 400);
  }
  if (!location) {
    throw new AppError('Lokasi tidak ditemukan', 400);
  }

  const newProduct = await prisma.products.create({
    data: { name, sku, description, stock, minimumStock, categoryId, locationId },
  });

  logger.info({ event: 'PRODUCT_CREATED', id: newProduct.id }, `Produk ${name} berhasil dibuat`);

  if (userId) {
    await logActivity({
      userId,
      action: 'CREATE',
      entity: 'Products',
      entityId: newProduct.id,
      detail: { name, sku },
    });
  }

  res.status(201).json({
    success: true,
    message: 'Produk berhasil dibuat',
    data: newProduct,
  });
});

export const getAllProducts = catchAsync(async (req, res) => {
  const query = req.query as unknown as GetAllProductQuery;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const { search, sort = 'asc', categoryId, locationId } = query;

  const where: Record<string, unknown> = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { sku: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (locationId) {
    where.locationId = locationId;
  }

  const [data, total] = await Promise.all([
    prisma.products.findMany({
      where,
      orderBy: { name: sort },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.products.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  logger.info(
    { event: 'PRODUCTS_FETCHED', page, limit, total, search: search ?? null },
    'Berhasil mengambil data produk',
  );

  res.status(200).json({
    success: true,
    message: 'Produk berhasil diambil',
    data,
    pagination: { page, limit, total, totalPages },
  });
});

export const getProductById = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as GetProductByIdParams;

  const product = await prisma.products.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true } },
      location: { select: { id: true, name: true, code: true } },
    },
  });

  if (!product) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404);
  }

  logger.info({ event: 'PRODUCT_FETCHED', id }, `Produk ${id} berhasil diambil`);

  res.status(200).json({
    success: true,
    message: 'Produk berhasil diambil',
    data: product,
  });
});

export const getProductStock = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as GetProductByIdParams;

  const product = await prisma.products.findUnique({ where: { id } });

  if (!product) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404);
  }

  let status: 'safe' | 'low' | 'out';
  if (product.stock === 0) {
    status = 'out';
  } else if (product.stock < product.minimumStock) {
    status = 'low';
  } else {
    status = 'safe';
  }

  logger.info(
    { event: 'PRODUCT_STOCK_FETCHED', id, currentStock: product.stock, status },
    `Info stok produk ${product.name} berhasil diambil`,
  );

  res.status(200).json({
    success: true,
    message: 'Info stok produk berhasil diambil',
    data: {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      currentStock: product.stock,
      minimumStock: product.minimumStock,
      status,
    },
  });
});

export const updateProduct = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as UpdateProductParams;
  const { name, sku, description, minimumStock, isActive, categoryId, locationId } =
    req.body as UpdateProductRequest;
  const userId = (req as AuthRequest).user?.userId;

  const existing = await prisma.products.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404);
  }

  const duplicate = await prisma.products.findFirst({
    where: { sku, id: { not: id } },
  });
  if (duplicate) {
    throw new AppError(`SKU ${sku} sudah digunakan oleh produk lain`, 409);
  }

  const [category, location] = await Promise.all([
    prisma.categories.findUnique({ where: { id: categoryId } }),
    prisma.locations.findUnique({ where: { id: locationId } }),
  ]);

  if (!category) {
    throw new AppError('Kategori tidak ditemukan', 400);
  }
  if (!location) {
    throw new AppError('Lokasi tidak ditemukan', 400);
  }

  const updatedProduct = await prisma.products.update({
    where: { id },
    data: { name, sku, description, minimumStock, isActive, categoryId, locationId },
  });

  logger.info({ event: 'PRODUCT_UPDATED', id }, `Produk ${id} berhasil diupdate`);

  if (userId) {
    await logActivity({
      userId,
      action: 'UPDATE',
      entity: 'Products',
      entityId: updatedProduct.id,
      detail: { changes: { name, sku, description, minimumStock, isActive } },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Produk berhasil diupdate',
    data: updatedProduct,
  });
});

export const deleteProduct = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as DeleteProductParams;
  const userId = (req as AuthRequest).user?.userId;

  const existing = await prisma.products.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404);
  }

  const movementCount = await prisma.stock_Movements.count({ where: { productId: id } });
  if (movementCount > 0) {
    throw new AppError('Produk tidak bisa dihapus karena memiliki riwayat stock movement', 400);
  }

  const deletedProduct = await prisma.products.delete({ where: { id } });

  logger.info({ event: 'PRODUCT_DELETED', id }, `Produk ${id} berhasil dihapus`);

  if (userId) {
    await logActivity({
      userId,
      action: 'DELETE',
      entity: 'Products',
      entityId: deletedProduct.id,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Produk berhasil dihapus',
    data: deletedProduct,
  });
});
