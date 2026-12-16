import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(200),
  ownerId: z.uuid().optional(),
  contentRef: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "active", "retired"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "active", "retired"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
