import { z } from "zod";

export const createSchema = z.strictObject({
  supplierId: z.uuid().optional(),
  invoiceRef: z.string().trim().min(1).max(200),
  amount: z.number().nonnegative(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
  dueOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["received", "approved", "partially_paid", "paid", "disputed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["received", "approved", "partially_paid", "paid", "disputed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
