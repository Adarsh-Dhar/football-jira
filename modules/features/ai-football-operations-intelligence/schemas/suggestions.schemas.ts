import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  agentId: z.uuid().optional(),
  rationale: z.string().max(10000).optional(),
  decidedById: z.uuid().optional(),
  decidedAt: z.iso.datetime().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["proposed", "accepted", "rejected"]).optional(),
});
export const generateSchema = z.strictObject({
  count: z.coerce.number().int().min(1).max(5).optional(),
  focus: z.string().trim().min(1).max(500).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["proposed", "accepted", "rejected"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
