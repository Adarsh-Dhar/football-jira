import { z } from "zod";

export const createSchema = z.strictObject({
  staffId: z.uuid(),
  fromDepartmentId: z.uuid().optional(),
  toDepartmentId: z.uuid(),
  effectiveOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["requested", "approved", "rejected", "completed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["requested", "approved", "rejected", "completed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
