import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";
import { consentTypeSchema } from "./guardian-consents.schemas.ts";
import { guardianRelationshipSchema } from "./guardians.schemas.ts";

export const playerStatusSchema = z.enum([
  "active",
  "inactive",
  "trial",
  "withdrawn",
  "graduated",
]);

const embeddedGuardianSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.email().optional(),
  phone: z.string().min(5).max(30).optional(),
  relationship: guardianRelationshipSchema,
  isPrimary: z.boolean().optional(),
  canCollect: z.boolean().optional(),
  canConsent: z.boolean().optional(),
  contactPermissions: z
    .array(z.string().min(1).max(100))
    .optional(),
});

const embeddedConsentSchema = z.object({
  consentType: consentTypeSchema,
  purpose: z.string().min(1).max(500),
  version: z.string().max(50).optional(),
  validUntil: isoDateSchema.optional(),
});

export const createPlayerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  dateOfBirth: isoDateSchema,
  gender: z.enum(["male", "female", "other"]).optional(),
  status: playerStatusSchema.optional(),
  teamId: z.string().min(1).max(128).optional(),
  guardian: embeddedGuardianSchema.optional(),
  consents: z.array(embeddedConsentSchema).optional(),
});

export const updatePlayerSchema =
  createPlayerSchema.partial();

export const updatePlayerStatusSchema = z.object({
  status: playerStatusSchema,
  reason: z.string().max(500).optional(),
});

export const listPlayersQuerySchema =
  paginationQuerySchema.extend({
    teamId: z.string().max(128).optional(),
    status: playerStatusSchema.optional(),
    ageGroup: z.string().max(20).optional(),
  });

export const playerIdParamsSchema =
  idParamsSchema("playerId");
