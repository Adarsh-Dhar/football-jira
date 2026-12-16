import { z } from "zod";

export const createSchema = z.strictObject({
  tripId: z.uuid(),
  description: z.string().trim().min(1).max(200),
  reportedAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "mitigating", "resolved"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "mitigating", "resolved"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
