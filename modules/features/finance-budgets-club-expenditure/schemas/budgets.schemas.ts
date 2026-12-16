import { z } from "zod";

export const createSchema = z.strictObject({
  departmentId: z.uuid().optional(),
  name: z.string().trim().min(1).max(200),
  fiscalYear: z.string().trim().min(1).max(200),
  amount: z.number().nonnegative(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "approved", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "approved", "closed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
