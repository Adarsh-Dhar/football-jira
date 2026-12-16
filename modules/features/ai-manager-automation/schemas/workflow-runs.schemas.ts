import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  ruleId: z.uuid().optional(),
  subjectId: z.uuid().optional(),
  startedAt: z.iso.datetime().optional(),
  finishedAt: z.iso.datetime().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["queued", "running", "awaiting_approval", "completed", "failed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["queued", "running", "awaiting_approval", "completed", "failed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
