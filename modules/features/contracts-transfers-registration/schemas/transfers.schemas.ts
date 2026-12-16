import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  playerId: z.uuid().optional(),
  otherClub: z.string().max(10000).optional(),
  direction: z.string().max(10000).optional(),
  windowId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["negotiating", "approved", "completed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["negotiating", "approved", "completed", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
