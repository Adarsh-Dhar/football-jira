import { z } from "zod";

export const createSchema = z.strictObject({
  fixtureId: z.uuid(),
  playerId: z.uuid(),
  role: z.string().trim().max(2000).optional(),
  status: z.enum(["selected", "bench", "excluded"]).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["selected", "bench", "excluded"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["selected", "bench", "excluded"]).optional(),
  fixtureId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });

export const teamSheetSaveSchema = z.strictObject({
  fixtureId: z.uuid(),
  formation: z.string().trim().min(1).max(50),
  starterCount: z.number().int().positive().max(20).optional(),
});
export const teamSheetFinalizeSchema = z.strictObject({
  fixtureId: z.uuid(),
});
export const teamSheetQuerySchema = z.strictObject({
  fixtureId: z.uuid(),
});
