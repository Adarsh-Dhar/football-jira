import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  categoryId: z.uuid(),
  occurredOn: z.iso.date(),
  description: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["reported", "under_review", "sanction_proposed", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["reported", "under_review", "sanction_proposed", "closed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
