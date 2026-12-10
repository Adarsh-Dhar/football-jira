import { z } from "zod";

export const createSchema = z.strictObject({
  injuryId: z.uuid(),
  staffId: z.uuid(),
  responsibility: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["assigned", "ended"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["assigned", "ended"]).optional(),
  injuryId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
