import { z } from "zod";

export const createSchema = z.strictObject({
  staffId: z.uuid(),
  course: z.string().trim().min(1).max(200),
  completedOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
