import { z } from "zod";

export const createSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  capacity: z.number().int().optional(),
  price: z.number().nonnegative().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "on_sale", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "on_sale", "closed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
