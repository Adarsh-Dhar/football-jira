import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  loadDate: z.iso.date(),
  loadValue: z.number().nonnegative().optional(),
  loadUnit: z.string().trim().max(2000).optional(),
  sourceRef: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
