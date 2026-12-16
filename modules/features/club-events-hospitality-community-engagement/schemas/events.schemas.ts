import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  eventType: z.string().trim().min(1).max(200),
  startsAt: z.iso.datetime({ offset: true }),
  venue: z.string().trim().max(2000).optional(),
  description: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["planned", "confirmed", "completed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["planned", "confirmed", "completed", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
