import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';
import type {
  CreateCategoryRequest,
  GetAllCategoryQuery,
  GetCategoryByIdParams,
  UpdateCategoryRequest,
  UpdateCategoryParams,
  DeleteCategoryParams,
} from '../models/category.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createCategory = catchAsync(async (req, res) => {
  const { name, description } = req.body as CreateCategoryRequest;

  const isExist = await prisma.categories.findUnique({ where: { name } });
  if (isExist) {
    throw new AppError(`Kategori dengan nama ${name} sudah ada`, 409);
  }

  const newCategory = await prisma.categories.create({
    data: { name, description },
  });

  logger.info(
    { event: 'CATEGORY_CREATED', id: newCategory.id },
    `Kategori ${name} berhasil dibuat`,
  );

  res.status(201).json({
    success: true,
    message: 'Kategori berhasil dibuat',
    data: newCategory,
  });
});

export const getAllCategories = catchAsync(async (req, res) => {
  const query = req.query as unknown as GetAllCategoryQuery;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const { search, sort = 'asc' } = query;

  const where: Record<string, unknown> = {};

  if (search) {
    where.name = { contains: search, mode: 'insensitive' };
  }

  const [data, total] = await Promise.all([
    prisma.categories.findMany({
      where,
      orderBy: { name: sort },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.categories.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  logger.info(
    { event: 'CATEGORIES_FETCHED', page, limit, total, search: search ?? null },
    'Berhasil mengambil data kategori',
  );

  res.status(200).json({
    success: true,
    message: 'Kategori berhasil diambil',
    data,
    pagination: { page, limit, total, totalPages },
  });
});

export const getCategoryById = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as GetCategoryByIdParams;

  const category = await prisma.categories.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!category) {
    throw new AppError(`Kategori dengan ID ${id} tidak ditemukan`, 404);
  }

  logger.info({ event: 'CATEGORY_FETCHED', id }, `Kategori ${id} berhasil diambil`);

  res.status(200).json({
    success: true,
    message: 'Kategori berhasil diambil',
    data: category,
  });
});

export const updateCategory = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as UpdateCategoryParams;
  const { name, description, isActive } = req.body as UpdateCategoryRequest;

  const existing = await prisma.categories.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(`Kategori dengan ID ${id} tidak ditemukan`, 404);
  }

  const duplicate = await prisma.categories.findFirst({
    where: { name, id: { not: id } },
  });
  if (duplicate) {
    throw new AppError(`Nama ${name} sudah digunakan oleh kategori lain`, 409);
  }

  const updatedCategory = await prisma.categories.update({
    where: { id },
    data: { name, description, isActive },
  });

  logger.info({ event: 'CATEGORY_UPDATED', id }, `Kategori ${id} berhasil diupdate`);

  res.status(200).json({
    success: true,
    message: 'Kategori berhasil diupdate',
    data: updatedCategory,
  });
});

export const deleteCategory = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as DeleteCategoryParams;

  const existing = await prisma.categories.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(`Kategori dengan ID ${id} tidak ditemukan`, 404);
  }

  const productCount = await prisma.products.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw new AppError('Kategori tidak bisa dihapus karena masih digunakan oleh produk', 400);
  }

  const deletedCategory = await prisma.categories.delete({ where: { id } });

  logger.info({ event: 'CATEGORY_DELETED', id }, `Kategori ${id} berhasil dihapus`);

  res.status(200).json({
    success: true,
    message: 'Kategori berhasil dihapus',
    data: deletedCategory,
  });
});
