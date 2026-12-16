import { z } from "zod";

export const createSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  categoryGroup: z.string().trim().min(1).max(200),
  policyId: z.uuid().optional(),
  defaultAmount: z.number().nonnegative().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "retired"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "retired"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
