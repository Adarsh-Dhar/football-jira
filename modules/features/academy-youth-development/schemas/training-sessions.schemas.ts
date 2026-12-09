import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  isoDateTimeSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const sessionStatusSchema = z.enum([
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
]);

export const createTrainingSessionSchema = z.object({
  teamId: z.string().min(1).max(128),
  title: z.string().min(1).max(200),
  scheduledAt: isoDateTimeSchema,
  endsAt: isoDateTimeSchema.optional(),
  location: z.string().max(200).optional(),
  focus: z.string().max(500).optional(),
  coachIds: z.array(z.string().min(1).max(128)).optional(),
  playerIds: z.array(z.string().min(1).max(128)).optional(),
});

export const updateTrainingSessionSchema =
  createTrainingSessionSchema.partial();

export const cancelSessionSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const assignSessionStaffSchema = z.object({
  coachIds: z.array(z.string().min(1).max(128)),
});

export const listSessionsQuerySchema =
  paginationQuerySchema
    .extend({
      teamId: z.string().max(128).optional(),
      status: sessionStatusSchema.optional(),
      from: isoDateSchema.optional(),
      to: isoDateSchema.optional(),
    });

export const sessionIdParamsSchema =
  idParamsSchema("sessionId");

export const sessionParticipantParamsSchema = z.object({
  sessionId: z.string().min(1).max(128),
  playerId: z.string().min(1).max(128),
});
