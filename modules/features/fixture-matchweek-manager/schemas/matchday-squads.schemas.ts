import { z } from "zod";

const squadStatusSchema = z.enum(["selected", "bench", "excluded"]);
const squadClassificationSchema = z.enum([
  "starter",
  "substitute",
  "reserve",
  "excluded",
]);

export const createSchema = z.strictObject({
  fixtureId: z.uuid(),
  playerId: z.uuid(),
  role: z.string().trim().max(2000).optional(),
  status: squadStatusSchema.optional(),
  classification: squadClassificationSchema.optional(),
});
export const updateSchema = z.strictObject({
  role: z.string().trim().max(2000).optional(),
  status: squadStatusSchema.optional(),
  classification: squadClassificationSchema.optional(),
});
export const listQuerySchema = z.object({
  status: squadStatusSchema.optional(),
  classification: squadClassificationSchema.optional(),
  fixtureId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });

export const teamSheetSaveSchema = z.strictObject({
  fixtureId: z.uuid(),
  // The formation must exist in the server-side catalogue; the
  // starter count is derived server-side and is NOT accepted here.
  formation: z.string().trim().min(1).max(50),
});
export const teamSheetFinalizeSchema = z.strictObject({
  fixtureId: z.uuid(),
});
export const teamSheetQuerySchema = z.strictObject({
  fixtureId: z.uuid(),
});

/**
 * Atomic pitch-slot assignment. squadRowId places an existing
 * squad row in the slot; playerId resolves (or creates) the
 * fixture's squad row for that player; omitting both clears the
 * slot's occupant back to the substitute pool.
 */
export const teamSheetSlotParamsSchema = z.object({
  slot: z.string().trim().min(1).max(50),
});
export const teamSheetSlotSchema = z.strictObject({
  fixtureId: z.uuid(),
  squadRowId: z.uuid().nullable().optional(),
  playerId: z.uuid().optional(),
});
