import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  amount: z.number().nonnegative(),
  requesterId: z.uuid().optional(),
  budgetId: z.uuid().optional(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["submitted", "approved", "rejected", "ordered"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["submitted", "approved", "rejected", "ordered"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
