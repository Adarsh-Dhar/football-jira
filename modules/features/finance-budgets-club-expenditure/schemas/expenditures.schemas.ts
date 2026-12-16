import { z } from "zod";

export const createSchema = z.strictObject({
  category: z.string().trim().min(1).max(200),
  amount: z.number().nonnegative(),
  incurredOn: z.iso.date().optional(),
  matchweekRef: z.string().trim().max(2000).optional(),
  budgetId: z.uuid().optional(),
  budgetLineId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  budgetLineId: z.uuid().nullable().optional(),
});
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
