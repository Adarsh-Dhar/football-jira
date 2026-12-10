import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  injuryId: z.uuid().optional(),
  permittedActivity: z.string().trim().min(1).max(200),
  effectiveFrom: z.iso.date().optional(),
  effectiveTo: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "lifted"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "lifted"]).optional(),
  playerId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
