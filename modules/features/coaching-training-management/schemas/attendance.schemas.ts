import { z } from "zod";

export const createSchema = z.strictObject({
  sessionId: z.uuid(),
  playerId: z.uuid(),
  note: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  status: z.enum(["expected", "present", "absent", "late", "excused"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
