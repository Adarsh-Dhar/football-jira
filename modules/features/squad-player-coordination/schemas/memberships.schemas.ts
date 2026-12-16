import { z } from "zod";

export const createSchema = z.strictObject({
  squadId: z.uuid(),
  playerId: z.uuid(),
  joinedOn: z.iso.date().optional(),
  depthOrder: z.number().int().nonnegative().optional(),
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
