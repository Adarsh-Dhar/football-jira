import { z } from "zod";

import {
  idParamsSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const attendanceStatusSchema = z.enum([
  "present",
  "absent",
  "late",
  "excused",
]);

export const absenceReasonSchema = z.enum([
  "illness",
  "injury",
  "family",
  "transport",
  "other",
]);

export const recordAttendanceSchema = z.object({
  sessionId: z.string().min(1).max(128).optional(),
  records: z
    .array(
      z.object({
        playerId: z.string().min(1).max(128),
        status: attendanceStatusSchema,
        reason: absenceReasonSchema.optional(),
        notes: z.string().max(500).optional(),
      }),
    )
    .min(1),
});

export const updateAttendanceSchema = z.object({
  status: attendanceStatusSchema,
  reason: absenceReasonSchema.optional(),
  notes: z.string().max(500).optional(),
});

export const listAttendanceQuerySchema =
  paginationQuerySchema.extend({
    sessionId: z.string().max(128).optional(),
    teamId: z.string().max(128).optional(),
    playerId: z.string().max(128).optional(),
    status: attendanceStatusSchema.optional(),
  });

export const attendanceIdParamsSchema =
  idParamsSchema("attendanceId");

export const teamSummaryParamsSchema = z.object({
  teamId: z.string().min(1).max(128),
});

export const playerAttendanceParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
  attendanceId: z.string().min(1).max(128),
});
