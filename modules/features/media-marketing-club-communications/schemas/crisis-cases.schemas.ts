import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  severity: z.string().max(10000).optional(),
  plan: z.string().max(10000).optional(),
  ownerId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "contained", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "contained", "closed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
