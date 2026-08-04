import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';
import { logActivity } from '../services/activity-log.service';
import type { AuthRequest } from '../models/auth.model';
import type {
  CreateLocationRequest,
  GetAllLocationQuery,
  GetLocationByIdParams,
  UpdateLocationRequest,
  UpdateLocationParams,
  DeleteLocationParams,
} from '../models/location.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createLocation = catchAsync(async (req, res) => {
  const { name, code } = req.body as CreateLocationRequest;
  const userId = (req as AuthRequest).user?.userId;

  const duplicate = await prisma.locations.findFirst({
    where: { OR: [{ name }, { code }] },
  });
  if (duplicate) {
    throw new AppError('Nama atau kode lokasi sudah digunakan', 409);
  }

  const newLocation = await prisma.locations.create({
    data: { name, code },
  });

  logger.info({ event: 'LOCATION_CREATED', id: newLocation.id }, `Lokasi ${name} berhasil dibuat`);

  if (userId) {
    await logActivity({
      userId,
      action: 'CREATE',
      entity: 'Locations',
      entityId: newLocation.id,
      detail: { name, code },
    });
  }

  res.status(201).json({
    success: true,
    message: 'Lokasi berhasil dibuat',
    data: newLocation,
  });
});

export const getAllLocations = catchAsync(async (req, res) => {
  const query = req.query as unknown as GetAllLocationQuery;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const { search, sort = 'asc' } = query;

  const where: Record<string, unknown> = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { code: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.locations.findMany({
      where,
      orderBy: { name: sort },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.locations.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  logger.info(
    { event: 'LOCATIONS_FETCHED', page, limit, total, search: search ?? null },
    'Berhasil mengambil data lokasi',
  );

  res.status(200).json({
    success: true,
    message: 'Lokasi berhasil diambil',
    data,
    pagination: { page, limit, total, totalPages },
  });
});

export const getLocationById = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as GetLocationByIdParams;

  const location = await prisma.locations.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!location) {
    throw new AppError(`Lokasi dengan ID ${id} tidak ditemukan`, 404);
  }

  logger.info({ event: 'LOCATION_FETCHED', id }, `Lokasi ${id} berhasil diambil`);

  res.status(200).json({
    success: true,
    message: 'Lokasi berhasil diambil',
    data: location,
  });
});

export const updateLocation = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as UpdateLocationParams;
  const { name, code, isActive } = req.body as UpdateLocationRequest;
  const userId = (req as AuthRequest).user?.userId;

  const existing = await prisma.locations.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(`Lokasi dengan ID ${id} tidak ditemukan`, 404);
  }

  const duplicate = await prisma.locations.findFirst({
    where: { id: { not: id }, OR: [{ name }, { code }] },
  });
  if (duplicate) {
    throw new AppError('Nama atau kode lokasi sudah digunakan oleh lokasi lain', 409);
  }

  const updatedLocation = await prisma.locations.update({
    where: { id },
    data: { name, code, isActive },
  });

  logger.info({ event: 'LOCATION_UPDATED', id }, `Lokasi ${id} berhasil diupdate`);

  if (userId) {
    await logActivity({
      userId,
      action: 'UPDATE',
      entity: 'Locations',
      entityId: updatedLocation.id,
      detail: { changes: { name, code, isActive } },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Lokasi berhasil diupdate',
    data: updatedLocation,
  });
});

export const deleteLocation = catchAsync(async (req, res) => {
  const { id } = req.params as unknown as DeleteLocationParams;
  const userId = (req as AuthRequest).user?.userId;

  const existing = await prisma.locations.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(`Lokasi dengan ID ${id} tidak ditemukan`, 404);
  }

  const productCount = await prisma.products.count({ where: { locationId: id } });
  if (productCount > 0) {
    throw new AppError('Lokasi tidak bisa dihapus karena masih digunakan oleh produk', 400);
  }

  const deletedLocation = await prisma.locations.delete({ where: { id } });

  logger.info({ event: 'LOCATION_DELETED', id }, `Lokasi ${id} berhasil dihapus`);

  if (userId) {
    await logActivity({
      userId,
      action: 'DELETE',
      entity: 'Locations',
      entityId: deletedLocation.id,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Lokasi berhasil dihapus',
    data: deletedLocation,
  });
});
