import { z } from "zod";

export const createSchema = z.strictObject({
  facilityId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["requested", "confirmed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["requested", "confirmed", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
