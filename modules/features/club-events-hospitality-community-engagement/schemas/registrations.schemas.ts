import { z } from "zod";

export const createSchema = z.strictObject({
  eventId: z.uuid(),
  attendeeName: z.string().trim().min(1).max(200),
  attendeeType: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["registered", "attended", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["registered", "attended", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
