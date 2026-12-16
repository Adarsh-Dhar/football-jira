import { z } from "zod";

export const createSchema = z.strictObject({
  giver: z.string().trim().min(1).max(200),
  recipientId: z.uuid(),
  valueEstimate: z.number().nonnegative().optional(),
  description: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["disclosed", "approved", "rejected"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["disclosed", "approved", "rejected"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
