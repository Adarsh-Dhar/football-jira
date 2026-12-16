import { z } from "zod";

const LINEUP_STATUS = z.enum(["draft", "confirmed"]);

/**
 * Structured lineup payload persisted in the lineup JSONB column.
 * The object is loose so legacy keys written by older clients are
 * preserved; semantic validation (squad membership, duplicates,
 * starting XI size, goalkeeper count, eligibility) happens in
 * LineupService where the club's squad data is available.
 */
export const lineupPlayerSchema = z.strictObject({
  playerId: z.uuid(),
  position: z.string().trim().max(50).optional(),
  x: z.number().min(0).max(100).optional(),
  y: z.number().min(0).max(100).optional(),
  role: z.string().trim().max(200).optional(),
  instructions: z.string().trim().max(1000).optional(),
});

export const lineupSubstituteSchema = z.strictObject({
  playerId: z.uuid(),
  position: z.string().trim().max(50).optional(),
  role: z.string().trim().max(200).optional(),
  instructions: z.string().trim().max(1000).optional(),
});

export const lineupPayloadSchema = z.looseObject({
  gamePlanId: z.uuid().optional(),
  formationId: z.uuid().optional(),
  formation: z.string().trim().max(200).optional(),
  starters: z.array(lineupPlayerSchema).max(30).optional(),
  substitutes: z.array(lineupSubstituteSchema).max(30).optional(),
  captainId: z.uuid().optional(),
  notes: z.string().trim().max(4000).optional(),
});

export const createSchema = z.strictObject({
  gamePlanId: z.uuid(),
  lineup: lineupPayloadSchema.optional(),
});
export const updateSchema = z.strictObject({
  gamePlanId: z.uuid().optional(),
  lineup: lineupPayloadSchema.optional(),
  status: LINEUP_STATUS.optional(),
});
export const listQuerySchema = z.object({
  status: LINEUP_STATUS.optional(),
  gamePlanId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
