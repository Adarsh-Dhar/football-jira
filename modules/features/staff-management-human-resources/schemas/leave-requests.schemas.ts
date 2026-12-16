import { z } from "zod";

export const createSchema = z.strictObject({
  staffId: z.uuid(),
  startsOn: z.iso.date(),
  endsOn: z.iso.date(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["requested", "approved", "rejected", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["requested", "approved", "rejected", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
