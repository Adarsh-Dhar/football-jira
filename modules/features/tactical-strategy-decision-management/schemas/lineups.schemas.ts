import { z } from "zod";

const LINEUP_STATUS = z.enum(["draft", "confirmed"]);

export const createSchema = z.strictObject({
  gamePlanId: z.uuid(),
  lineup: z.record(z.string(), z.unknown()).optional(),
});
export const updateSchema = z.strictObject({
  gamePlanId: z.uuid().optional(),
  lineup: z.record(z.string(), z.unknown()).optional(),
  status: LINEUP_STATUS.optional(),
});
export const listQuerySchema = z.object({
  status: LINEUP_STATUS.optional(),
  gamePlanId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
