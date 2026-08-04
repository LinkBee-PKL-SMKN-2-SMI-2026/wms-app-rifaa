import z from 'zod';

export const CreateLocationSchema = z.object({
  body: z.object({
    name: z.string({ error: 'Nama wajib diisi' }).min(3, 'Nama minimal 3 karakter'),
    code: z.string({ error: 'Kode wajib diisi' }).max(10, 'Kode maksimal 10 karakter'),
  }),
});

export const GetAllLocationSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().optional(),
    sort: z.enum(['asc', 'desc']).default('asc'),
  }),
});

export const GetLocationByIdSchema = z.object({
  params: z.object({
    id: z.uuid({ error: 'ID harus berupa UUID yang valid' }),
  }),
});

export const UpdateLocationSchema = z.object({
  params: z.object({
    id: z.uuid({ error: 'ID harus berupa UUID yang valid' }),
  }),
  body: z.object({
    name: z.string({ error: 'Nama wajib diisi' }).min(3, 'Nama minimal 3 karakter'),
    code: z.string({ error: 'Kode wajib diisi' }).max(10, 'Kode maksimal 10 karakter'),
    isActive: z.coerce.boolean().optional(),
  }),
});

export const DeleteLocationSchema = z.object({
  params: z.object({
    id: z.uuid({ error: 'ID harus berupa UUID yang valid' }),
  }),
});
