import { z } from "zod";

export const createSchema = z.strictObject({
  sessionId: z.uuid(),
  coachId: z.uuid(),
  role: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["assigned", "confirmed", "declined"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["assigned", "confirmed", "declined"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
