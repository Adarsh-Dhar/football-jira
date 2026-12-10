import { z } from "zod";

export const createSchema = z.strictObject({
  label: z.string().trim().min(1).max(200),
  startsOn: z.iso.date(),
  endsOn: z.iso.date(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["planning", "active", "completed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["planning", "active", "completed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
