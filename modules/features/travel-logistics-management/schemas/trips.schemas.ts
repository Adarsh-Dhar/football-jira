import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  tripType: z.string().trim().min(1).max(200),
  departsAt: z.iso.datetime({ offset: true }),
  returnsAt: z.iso.datetime({ offset: true }).optional(),
  destination: z.string().trim().max(2000).optional(),
  fixtureId: z.uuid().nullish(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["planning", "confirmed", "in_progress", "completed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["planning", "confirmed", "in_progress", "completed", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
