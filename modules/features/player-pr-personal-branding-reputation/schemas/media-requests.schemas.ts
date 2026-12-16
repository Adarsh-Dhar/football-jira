import { z } from "zod";

export const createSchema = z.strictObject({
  outlet: z.string().trim().min(1).max(200),
  requestType: z.string().trim().min(1).max(200),
  requestedFor: z.iso.datetime({ offset: true }).optional(),
  playerId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["received", "approved", "declined", "scheduled", "completed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["received", "approved", "declined", "scheduled", "completed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
