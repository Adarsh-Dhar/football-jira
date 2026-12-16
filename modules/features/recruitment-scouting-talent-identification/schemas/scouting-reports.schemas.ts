import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  targetId: z.uuid().optional(),
  authorId: z.uuid().optional(),
  technical: z.string().max(10000).optional(),
  tactical: z.string().max(10000).optional(),
  summary: z.string().max(10000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "submitted"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "submitted"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
