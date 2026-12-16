import { z } from "zod";

export const createSchema = z.strictObject({
  accommodationId: z.uuid(),
  tripId: z.uuid().optional(),
  checkIn: z.iso.date(),
  checkOut: z.iso.date(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["requested", "confirmed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["requested", "confirmed", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
