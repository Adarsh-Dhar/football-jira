import { z } from "zod";

export const createSchema = z.strictObject({
  rehabPlanId: z.uuid(),
  scheduledAt: z.iso.datetime({ offset: true }),
});
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  status: z.enum(["scheduled", "attended", "missed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
