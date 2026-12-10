import { z } from "zod";

export const createSchema = z.strictObject({
  gamePlanId: z.uuid(),
  playerId: z.uuid(),
  role: z.string().trim().min(1).max(200),
});
export const updateSchema = z.strictObject({
  gamePlanId: z.uuid().optional(),
  playerId: z.uuid().optional(),
  role: z.string().trim().min(1).max(200).optional(),
});
export const listQuerySchema = z.object({
  gamePlanId: z.uuid().optional(),
  playerId: z.uuid().optional(),
  role: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
