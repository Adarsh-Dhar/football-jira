import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  appointmentType: z.string().trim().min(1).max(200),
  scheduledAt: z.iso.datetime({ offset: true }),
  clinicianId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["scheduled", "completed", "cancelled", "no_show"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["scheduled", "completed", "cancelled", "no_show"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
