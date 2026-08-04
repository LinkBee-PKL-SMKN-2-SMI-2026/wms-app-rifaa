import z from 'zod';

export const CreateProductSchema = z.object({
  body: z.object({
    name: z.string({ error: 'Nama wajib diisi' }).min(3, 'Nama minimal 3 karakter'),
    sku: z.string({ error: 'SKU wajib diisi' }).min(1, 'SKU tidak boleh kosong'),
    description: z.string().optional(),
    stock: z.number().int().min(0).default(0),
    minimumStock: z.number().int().min(0).default(10),
    categoryId: z.uuid({ error: 'Category ID harus UUID valid' }),
    locationId: z.uuid({ error: 'Location ID harus UUID valid' }),
  }),
});

export const GetAllProductSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().optional(),
    sort: z.enum(['asc', 'desc']).default('asc'),
    categoryId: z.uuid().optional(),
    locationId: z.uuid().optional(),
  }),
});

export const GetProductByIdSchema = z.object({
  params: z.object({
    id: z.uuid({ error: 'ID harus berupa UUID yang valid' }),
  }),
});

export const UpdateProductSchema = z.object({
  params: z.object({
    id: z.uuid({ error: 'ID harus berupa UUID yang valid' }),
  }),
  body: z.object({
    name: z.string({ error: 'Nama wajib diisi' }).min(3, 'Nama minimal 3 karakter'),
    sku: z.string({ error: 'SKU wajib diisi' }).min(1, 'SKU tidak boleh kosong'),
    description: z.string().optional(),
    minimumStock: z.number().int().min(0),
    isActive: z.coerce.boolean().optional(),
    categoryId: z.uuid({ error: 'Category ID harus UUID valid' }),
    locationId: z.uuid({ error: 'Location ID harus UUID valid' }),
  }),
});

export const DeleteProductSchema = z.object({
  params: z.object({
    id: z.uuid({ error: 'ID harus berupa UUID yang valid' }),
  }),
});
