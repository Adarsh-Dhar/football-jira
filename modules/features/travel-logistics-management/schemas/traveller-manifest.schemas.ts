import { z } from "zod";

export const createSchema = z.strictObject({
  tripId: z.uuid(),
  personId: z.uuid(),
  personType: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["confirmed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["confirmed", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
