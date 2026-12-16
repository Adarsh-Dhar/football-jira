import { z } from "zod";

export const createSchema = z.strictObject({
  roleId: z.uuid(),
  personId: z.uuid(),
  startsOn: z.iso.date().optional(),
  endsOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "ended"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "ended"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
