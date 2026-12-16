import { z } from "zod";

export const createSchema = z.strictObject({
  injuryId: z.uuid(),
  playerId: z.uuid(),
  clearedOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["pending", "cleared", "withheld"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["pending", "cleared", "withheld"]).optional(),
  injuryId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
