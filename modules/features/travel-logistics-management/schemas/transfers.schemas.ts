import { z } from "zod";

export const createSchema = z.strictObject({
  tripId: z.uuid(),
  pickupAt: z.iso.datetime({ offset: true }).optional(),
  pickupLocation: z.string().trim().max(2000).optional(),
  vehicleRef: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["requested", "confirmed", "done"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["requested", "confirmed", "done"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
