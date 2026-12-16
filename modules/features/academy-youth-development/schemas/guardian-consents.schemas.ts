import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
} from "./common.schemas.ts";

export const consentTypeSchema = z.enum([
  "photography",
  "medical_treatment",
  "activity_participation",
  "data_processing",
  "event_attendance",
  "travel",
  "other",
]);

export const createConsentRequestSchema = z.object({
  playerId: z.string().min(1).max(128),
  guardianId: z.string().min(1).max(128),
  consentType: consentTypeSchema,
  purpose: z.string().min(1).max(500),
  version: z.string().max(50).optional(),
  validUntil: isoDateSchema.optional(),
});

export const updateConsentSchema = z.object({
  purpose: z.string().min(1).max(500).optional(),
  version: z.string().max(50).optional(),
  validUntil: isoDateSchema.optional(),
});

export const recordConsentDecisionSchema = z.object({
  decision: z.enum(["granted", "withdrawn"]),
  notes: z.string().max(1000).optional(),
});

export const checkConsentQuerySchema = z.object({
  playerId: z.string().min(1).max(128).optional(),
  consentType: consentTypeSchema,
  purpose: z.string().min(1).max(500),
  version: z.string().max(50).optional(),
});

export const consentIdParamsSchema =
  idParamsSchema("consentId");

export const listConsentsQuerySchema = z.object({
  playerId: z.string().min(1).max(128).optional(),
  guardianId: z.string().min(1).max(128).optional(),
  consentType: consentTypeSchema.optional(),
  status: z.string().max(50).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const playerConsentParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
  consentId: z.string().min(1).max(128),
});
