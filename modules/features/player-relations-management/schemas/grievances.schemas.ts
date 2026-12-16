import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  summary: z.string().trim().min(1).max(200),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["received", "under_review", "resolved", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["received", "under_review", "resolved", "closed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
