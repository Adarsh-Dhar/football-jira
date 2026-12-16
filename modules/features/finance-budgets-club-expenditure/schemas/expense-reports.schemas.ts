import { z } from "zod";

export const createSchema = z.strictObject({
  submitterId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  total: z.number().nonnegative().optional(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "submitted", "approved", "reimbursed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "submitted", "approved", "reimbursed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
