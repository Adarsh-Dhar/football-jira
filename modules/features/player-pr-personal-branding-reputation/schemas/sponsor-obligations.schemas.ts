import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  sponsor: z.string().trim().min(1).max(200),
  obligationType: z.string().trim().max(2000).optional(),
  dueOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["scheduled", "completed", "missed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["scheduled", "completed", "missed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
