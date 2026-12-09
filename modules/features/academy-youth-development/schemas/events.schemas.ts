import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  isoDateTimeSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const eventTypeSchema = z.enum([
  "camp",
  "tournament",
  "parent_meeting",
  "development",
  "match",
  "other",
]);

export const eventStatusSchema = z.enum([
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
]);

export const createEventSchema = z.object({
  title: z.string().min(1).max(200),
  type: eventTypeSchema,
  startsAt: isoDateTimeSchema,
  endsAt: isoDateTimeSchema.optional(),
  date: isoDateSchema.optional(),
  location: z.string().max(200).optional(),
  capacity: z.number().int().min(1).optional(),
  description: z.string().max(2000).optional(),
});

export const updateEventSchema =
  createEventSchema.partial();

export const cancelEventSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const registerParticipantSchema = z.object({
  playerId: z.string().min(1).max(128).optional(),
  guardianId: z.string().min(1).max(128).optional(),
  name: z.string().max(200).optional(),
});

export const listEventsQuerySchema =
  paginationQuerySchema.extend({
    type: eventTypeSchema.optional(),
    status: eventStatusSchema.optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  });

export const eventIdParamsSchema =
  idParamsSchema("eventId");

export const eventParticipantParamsSchema = z.object({
  eventId: z.string().min(1).max(128),
  participantId: z.string().min(1).max(128),
});
