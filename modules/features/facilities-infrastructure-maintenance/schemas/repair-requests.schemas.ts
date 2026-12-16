import { z } from "zod";

export const createSchema = z.strictObject({
  facilityId: z.uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  priority: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "assigned", "in_progress", "resolved"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "assigned", "in_progress", "resolved"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
