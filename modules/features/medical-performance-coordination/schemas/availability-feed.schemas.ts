import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  availabilityStatus: z.string().trim().min(1).max(200),
  sourceRef: z.string().trim().max(2000).optional(),
  receivedAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["received", "applied", "rejected"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["received", "applied", "rejected"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
