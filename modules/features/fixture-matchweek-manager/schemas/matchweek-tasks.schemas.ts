import { z } from "zod";

export const createSchema = z.strictObject({
  matchweekId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  departmentId: z.uuid().optional(),
  dueAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "done", "blocked"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "done", "blocked"]).optional(),
  matchweekId: z.uuid().optional(),
  dueBefore: z.iso.datetime({ offset: true }).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
