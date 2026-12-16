import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  scheduledAt: z.iso.datetime({ offset: true }),
  providerRef: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["scheduled", "attended", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["scheduled", "attended", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
