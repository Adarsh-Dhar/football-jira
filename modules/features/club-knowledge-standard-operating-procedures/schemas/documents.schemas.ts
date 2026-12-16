import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  docType: z.string().trim().min(1).max(200),
  ownerId: z.uuid().optional(),
  summary: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "in_review", "published", "retired"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "in_review", "published", "retired"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
