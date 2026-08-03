import 'dotenv/config';
import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { genSaltSync, hashSync } from 'bcrypt';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const salt = genSaltSync(10);

async function main() {
  console.log('🌱 Mulai melakukan seeding data...');

  // Seed 1 user Admin
  const admin = await prisma.users.upsert({
    where: { email: 'admin@wms.com' },
    update: {},
    create: {
      name: 'Admin WMS',
      email: 'admin@wms.com',
      password: hashSync('admin123', salt),
      role: 'ADMIN',
    },
  });

  // Seed 3 kategori
  const elektronik = await prisma.categories.upsert({
    where: { name: 'Elektronik' },
    update: {},
    create: {
      name: 'Elektronik',
      description: 'Kategori produk elektronik',
    },
  });

  const furniture = await prisma.categories.upsert({
    where: { name: 'Furniture' },
    update: {},
    create: {
      name: 'Furniture',
      description: 'Kategori produk furniture',
    },
  });

  const atk = await prisma.categories.upsert({
    where: { name: 'ATK' },
    update: {},
    create: {
      name: 'ATK',
      description: 'Kategori alat tulis kantor',
    },
  });

  // Seed 3 lokasi
  const rakA1 = await prisma.locations.upsert({
    where: { name: 'Rak A1' },
    update: {},
    create: {
      name: 'Rak A1',
      code: 'RK-A1',
    },
  });

  const rakA2 = await prisma.locations.upsert({
    where: { name: 'Rak A2' },
    update: {},
    create: {
      name: 'Rak A2',
      code: 'RK-A2',
    },
  });

  const gudangB1 = await prisma.locations.upsert({
    where: { name: 'Gudang B1' },
    update: {},
    create: {
      name: 'Gudang B1',
      code: 'GDG-B1',
    },
  });

  // Seed 5 produk
  const products = [
    {
      name: 'Laptop Asus ROG',
      sku: 'PRD-0001',
      description: 'Laptop gaming performa tinggi',
      stock: 15,
      minimumStock: 5,
      categoryId: elektronik.id,
      locationId: rakA1.id,
    },
    {
      name: 'Monitor Samsung 24 inch',
      sku: 'PRD-0002',
      description: 'Monitor LED full HD',
      stock: 12,
      minimumStock: 5,
      categoryId: elektronik.id,
      locationId: rakA1.id,
    },
    {
      name: 'Meja Kantor Minimalis',
      sku: 'PRD-0003',
      description: 'Meja kerja kayu minimalis',
      stock: 8,
      minimumStock: 3,
      categoryId: furniture.id,
      locationId: gudangB1.id,
    },
    {
      name: 'Kursi Kantor Ergonomic',
      sku: 'PRD-0004',
      description: 'Kursi kantor dengan sandaran ergonomis',
      stock: 10,
      minimumStock: 3,
      categoryId: furniture.id,
      locationId: gudangB1.id,
    },
    {
      name: 'Pulpen Standard AE7',
      sku: 'PRD-0005',
      description: 'Pulpen standar untuk kantor',
      stock: 100,
      minimumStock: 20,
      categoryId: atk.id,
      locationId: rakA2.id,
    },
  ];

  const seededProducts = [];
  for (const product of products) {
    const seeded = await prisma.products.upsert({
      where: { sku: product.sku },
      update: {},
      create: product,
    });
    seededProducts.push(seeded);
  }

  console.log('✅ Seeding selesai! Data yang dibuat:');
  console.log({
    admin,
    categories: [elektronik, furniture, atk].map((category) => category.name),
    locations: [rakA1, rakA2, gudangB1].map((location) => location.name),
    products: seededProducts.map((product) => product.name),
  });
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
