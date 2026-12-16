import { z } from "zod";

export const createSchema = z.strictObject({
  eventId: z.uuid(),
  guestName: z.string().trim().min(1).max(200),
  organisation: z.string().trim().max(2000).optional(),
  invitedBy: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["invited", "confirmed", "declined", "attended"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["invited", "confirmed", "declined", "attended"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
