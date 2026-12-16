import { z } from "zod";

export const createSchema = z.strictObject({
  fullName: z.string().trim().min(1).max(200),
  jobTitle: z.string().trim().min(1).max(200),
  departmentId: z.uuid().optional(),
  startOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "on_leave", "left"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "on_leave", "left"]).optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
