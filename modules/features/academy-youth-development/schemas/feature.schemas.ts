import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  isoDateTimeSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

// --- Educational commitments ---

export const enrollmentStatusSchema = z.enum([
  "enrolled",
  "pending",
  "suspended",
  "left",
]);

export const commitmentStatusSchema = z.enum([
  "active",
  "completed",
  "withdrawn",
]);

export const createCommitmentSchema = z.object({
  playerId: z.string().min(1).max(128),
  institutionName: z.string().min(1).max(300),
  level: z.string().max(100).optional(),
  enrollmentStatus: enrollmentStatusSchema.optional(),
  studyHoursPerWeek: z.number().min(0).max(80).optional(),
  startDate: isoDateSchema.optional(),
  endDate: isoDateSchema.optional(),
  notes: z.string().max(2000).optional(),
});

export const updateCommitmentSchema =
  createCommitmentSchema.omit({ playerId: true }).partial();

export const commitmentStatusUpdateSchema = z.object({
  status: commitmentStatusSchema,
});

export const listCommitmentsQuerySchema =
  paginationQuerySchema.extend({
    playerId: z.string().max(128).optional(),
    status: commitmentStatusSchema.optional(),
  });

export const playerCommitmentsParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
});

export const commitmentParamsSchema =
  idParamsSchema("commitmentId");

// --- Scholarships ---

export const scholarshipStatusSchema = z.enum([
  "applied",
  "under_review",
  "awarded",
  "rejected",
  "renewed",
  "expired",
  "withdrawn",
]);

export const createScholarshipSchema = z.object({
  playerId: z.string().min(1).max(128),
  name: z.string().min(1).max(300),
  description: z.string().max(2000).optional(),
  amount: z.number().nonnegative().optional(),
  currency: z.string().length(3).optional(),
  periodStart: isoDateSchema.optional(),
  periodEnd: isoDateSchema.optional(),
  notes: z.string().max(2000).optional(),
});

export const updateScholarshipSchema =
  createScholarshipSchema.omit({ playerId: true }).partial();

export const scholarshipDecisionSchema = z.object({
  decision: z.enum(["awarded", "rejected", "withdrawn"]),
  notes: z.string().max(2000).optional(),
});

export const listScholarshipsQuerySchema =
  paginationQuerySchema.extend({
    playerId: z.string().max(128).optional(),
    status: scholarshipStatusSchema.optional(),
  });

export const playerScholarshipsParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
});

export const scholarshipParamsSchema =
  idParamsSchema("scholarshipId");

// --- Loan / development placements ---

export const placementTypeSchema = z.enum([
  "loan",
  "development",
  "trial",
  "other",
]);

export const placementStatusSchema = z.enum([
  "proposed",
  "approved",
  "active",
  "completed",
  "terminated",
  "rejected",
]);

export const createPlacementSchema = z.object({
  playerId: z.string().min(1).max(128),
  placementType: placementTypeSchema,
  hostOrganization: z.string().min(1).max(300),
  hostTeamName: z.string().max(200).optional(),
  startDate: isoDateSchema,
  endDate: isoDateSchema.optional(),
  objective: z.string().max(2000).optional(),
});

export const updatePlacementSchema =
  createPlacementSchema.omit({ playerId: true }).partial();

export const placementOutcomeSchema = z.object({
  outcome: z.string().max(2000).optional(),
  notes: z.string().max(2000).optional(),
});

export const listPlacementsQuerySchema =
  paginationQuerySchema.extend({
    playerId: z.string().max(128).optional(),
    status: placementStatusSchema.optional(),
    placementType: placementTypeSchema.optional(),
  });

export const playerPlacementsParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
});

export const placementParamsSchema =
  idParamsSchema("placementId");

// --- Match fixtures ---

export const fixtureStatusSchema = z.enum([
  "scheduled",
  "postponed",
  "played",
  "cancelled",
  "walkover",
]);

export const createFixtureSchema = z.object({
  teamId: z.string().max(128).optional(),
  competition: z.string().max(200).optional(),
  round: z.string().max(100).optional(),
  opponentName: z.string().max(200).optional(),
  opponentTeamId: z.string().max(128).optional(),
  isHome: z.boolean().optional(),
  scheduledAt: isoDateTimeSchema,
  venue: z.string().max(300).optional(),
  notes: z.string().max(2000).optional(),
});

export const updateFixtureSchema =
  createFixtureSchema.partial();

export const fixtureResultSchema = z.object({
  homeScore: z.number().int().min(0),
  awayScore: z.number().int().min(0),
  notes: z.string().max(2000).optional(),
});

export const fixturePostponeSchema = z.object({
  scheduledAt: isoDateTimeSchema.optional(),
  reason: z.string().max(500).optional(),
});

export const fixtureCancelSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const listFixturesQuerySchema =
  paginationQuerySchema.extend({
    teamId: z.string().max(128).optional(),
    status: fixtureStatusSchema.optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  });

export const teamFixturesParamsSchema = z.object({
  teamId: z.string().min(1).max(128),
});

export const fixtureParamsSchema = idParamsSchema("fixtureId");
