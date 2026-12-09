import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  isoDateTimeSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const trialDecisionSchema = z.enum([
  "approved",
  "rejected",
  "waitlisted",
]);

export const createTrialApplicationSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  dateOfBirth: isoDateSchema,
  guardianName: z.string().min(1).max(200),
  guardianEmail: z.email(),
  guardianPhone: z.string().min(5).max(30).optional(),
  notes: z.string().max(1000).optional(),
});

export const scheduleTrialSchema = z.object({
  scheduledAt: isoDateTimeSchema,
  location: z.string().max(200).optional(),
  evaluatorIds: z.array(z.string().min(1).max(128)).optional(),
});

export const recordTrialFeedbackSchema = z.object({
  scores: z.record(z.string(), z.number()).optional(),
  notes: z.string().max(5000).optional(),
  source: z.enum(["scout", "coach"]).optional(),
});

export const recordTrialDecisionSchema = z.object({
  decision: trialDecisionSchema,
  notes: z.string().max(1000).optional(),
});

export const listTrialsQuerySchema =
  paginationQuerySchema.extend({
    status: z.string().max(50).optional(),
    decision: trialDecisionSchema.optional(),
  });

export const trialIdParamsSchema = idParamsSchema("trialId");
