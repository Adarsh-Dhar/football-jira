import { z } from "zod";

export const createSchema = z.strictObject({
  category: z.string().trim().min(1).max(200),
  summary: z.string().trim().max(2000).optional(),
  receivedAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["received", "triaged", "investigating", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["received", "triaged", "investigating", "closed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
