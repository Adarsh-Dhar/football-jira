import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const registrationStatusSchema = z.enum([
  "draft",
  "submitted",
  "approved",
  "rejected",
  "expired",
]);

export const createRegistrationSchema = z.object({
  playerId: z.string().min(1).max(128),
  competitionId: z.string().max(128).optional(),
  season: z.string().max(50).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export const updateRegistrationSchema =
  createRegistrationSchema.partial();

export const rejectRegistrationSchema = z.object({
  reason: z.string().min(1).max(1000),
});

export const listRegistrationsQuerySchema =
  paginationQuerySchema.extend({
    playerId: z.string().max(128).optional(),
    status: registrationStatusSchema.optional(),
    season: z.string().max(50).optional(),
  });

export const registrationIdParamsSchema =
  idParamsSchema("registrationId");

export const checkEligibilityQuerySchema = z.object({
  competitionId: z.string().min(1).max(128),
  asOf: isoDateSchema.optional(),
});
