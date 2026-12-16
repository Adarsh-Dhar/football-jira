import { z } from "zod";

export const createSchema = z.strictObject({
  incidentId: z.uuid(),
  sanctionType: z.string().trim().min(1).max(200),
  proposedAmount: z.number().nonnegative().optional(),
  currency: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["proposed", "approved", "notified", "paid", "disputed", "waived"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["proposed", "approved", "notified", "paid", "disputed", "waived"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
