import { z } from "zod";

export const createSchema = z.strictObject({
  fixtureId: z.uuid(),
  mealType: z.string().trim().min(1).max(200),
  servingTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["planned", "confirmed", "served"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["planned", "confirmed", "served"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
