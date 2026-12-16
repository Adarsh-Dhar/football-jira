import { z } from "zod";

export const createSchema = z.strictObject({
  source: z.string().trim().min(1).max(200),
  sessionRef: z.string().trim().max(2000).optional(),
  importedAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["pending", "processed", "failed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["pending", "processed", "failed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });

// ------------------------------------------------------------------
// GPS metric import pipeline
// ------------------------------------------------------------------

/**
 * One normalized measurement row, matching the documented CSV
 * import format:
 *   externalAthleteId, externalSessionId, sessionDate,
 *   metricKey, metricValue, metricUnit, source
 */
export const metricRowSchema = z.strictObject({
  externalAthleteId: z.string().trim().min(1).max(200),
  externalSessionId: z.string().trim().min(1).max(200).optional(),
  sessionDate: z.iso.date(),
  metricKey: z.string().trim().min(1).max(200),
  metricValue: z.number().finite(),
  metricUnit: z.string().trim().max(50).optional(),
  source: z.string().trim().max(200).optional(),
});

export const validateImportSchema = z.strictObject({
  source: z.string().trim().min(1).max(200),
  filename: z.string().trim().max(500).optional(),
  rows: z.array(metricRowSchema).min(1).max(10000),
});

export const commitImportSchema = validateImportSchema.extend({
  // externalAthleteId -> club playerId corrections supplied by the
  // user after reviewing unmapped athletes.
  mappings: z.record(z.string(), z.uuid()).optional(),
});

export const metricsQuerySchema = z.object({
  playerId: z.uuid().optional(),
  metricKey: z.string().trim().max(200).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(100),
});

export const upsertMappingSchema = z.strictObject({
  externalAthleteId: z.string().trim().min(1).max(200),
  playerId: z.uuid(),
  source: z.string().trim().max(200).optional(),
});
