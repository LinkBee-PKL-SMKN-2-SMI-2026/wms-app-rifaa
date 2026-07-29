import 'dotenv/config';
import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { genSaltSync, hashSync } from 'bcrypt';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });
const salt = genSaltSync(10)

async function main() {
  console.log('🌱 Mulai melakukan seeding data...');

  const User = await prisma.users.upsert({
    where: { email: 'admin@wms.com,' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@wms.com',
      password: hashSync('admin123', salt),
      role: 'ADMIN'
    }
  })

  const Elektronik = await prisma.categories.upsert({
    where: { name: 'Elektronik' },
    update: {},
    create: {
      name: 'Elektronik',
      description: 'Kategori elektronik'
    }
  })

  const Furniture = await prisma.categories.upsert({
    where: { name: 'Furniture' },
    update: {},
    create: {
      name: 'Furniture',
      description: 'Kategori Furniture'
    }
  })

  const ATK = await prisma.categories.upsert({
    where: { name: 'ATK' },
    update: {},
    create: {
      name: 'ATK',
      description: 'Kategori ATK'
    }
  })

  const RakA1 = await prisma.locations.upsert({
    where: { name: 'Rak A1' },
    update: {},
    create: {
      name: 'Rak A1',
      code: 'RK-A1', 
    }
  })

  const RakA2 = await prisma.locations.upsert({
    where: { name: 'Rak A2' },
    update: {},
    create: {
      name: 'Rak A2',
      code: 'RK-A2', 
    }
  })

  const GudangB1 = await prisma.locations.upsert({
    where: { name: 'Gudang B1' },
    update: {},
    create: {
      name: 'Gudang B1',
      code: 'GDG-A1', 
    }
  })

  const product1 = await prisma.products.upsert({
    where: {sku: 'PRD-0001'},
    update: {},
    create: {
      name: 'Laptop',
      sku: 'PRD-0001',
      description: 'Laptop',
      stock: 10,
      minimumStock: 5,
      categoryId: Elektronik.id,
      locationId: RakA1.id
    }
  })
  console.log('✅ Seeding selesai! Data yang dibuat:');
  console.log({ User });
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
