import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  fromTaskId: z.uuid().optional(),
  toTaskId: z.uuid().optional(),
  departmentId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["waiting", "satisfied", "blocked"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["waiting", "satisfied", "blocked"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
