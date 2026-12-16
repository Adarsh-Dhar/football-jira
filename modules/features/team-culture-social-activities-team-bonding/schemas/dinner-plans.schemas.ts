import { z } from "zod";

export const createSchema = z.strictObject({
  eventId: z.uuid(),
  restaurant: z.string().trim().min(1).max(200),
  reservationRef: z.string().trim().max(2000).optional(),
  seating: z.record(z.string(), z.unknown()).optional(),
  menu: z.record(z.string(), z.unknown()).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "booked", "done"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "booked", "done"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
