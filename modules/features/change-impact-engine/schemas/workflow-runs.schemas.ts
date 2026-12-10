import { z } from "zod";

export const createSchema = z.strictObject({
  templateId: z.uuid(),
  subjectRef: z.string().trim().max(2000).optional(),
  startedAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["running", "completed", "failed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["running", "completed", "failed", "cancelled"]).optional(),
  templateId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
