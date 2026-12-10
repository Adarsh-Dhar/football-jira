import { z } from "zod";

export const createSchema = z.strictObject({
  injuryId: z.uuid(),
  scheduledAt: z.iso.datetime({ offset: true }),
  clinicianId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
  injuryId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
