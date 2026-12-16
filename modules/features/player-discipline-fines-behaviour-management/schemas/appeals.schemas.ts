import { z } from "zod";

export const createSchema = z.strictObject({
  sanctionId: z.uuid(),
  grounds: z.string().trim().min(1).max(200),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["submitted", "under_review", "upheld", "overturned"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["submitted", "under_review", "upheld", "overturned"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
