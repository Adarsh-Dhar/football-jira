import { z } from "zod";

export const createSchema = z.strictObject({
  fixtureId: z.uuid(),
  playerId: z.uuid(),
  alertType: z.string().trim().min(1).max(200),
  raisedAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "acknowledged", "resolved"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "acknowledged", "resolved"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
