/**
 * Shared database types for the Academy module.
 *
 * The concrete driver (PostgreSQL via Drizzle, Prisma, Knex
 * or pg - see docs/decisions/001-database-choice.md) is not
 * chosen yet, so these types are intentionally driver-neutral.
 * Row types are refined once the ORM is selected; table names
 * are stable and referenced by migrations and repositories.
 */

/** Canonical table names used across migrations and repositories. */
export const ACADEMY_TABLES = {
  players: "academy_players",
  guardians: "guardians",
  playerGuardians: "player_guardians",
  guardianConsents: "guardian_consents",

  teams: "academy_teams",
  teamPlayers: "team_players",
  coaches: "academy_coaches",
  coachQualifications: "coach_qualifications",
  coachTeamAssignments: "coach_team_assignments",

  trainingSessions: "training_sessions",
  trainingPlans: "training_plans",
  sessionParticipants: "session_participants",
  attendanceRecords: "attendance_records",

  developmentPlans: "development_plans",
  developmentGoals: "development_goals",
  developmentReviews: "development_reviews",
  assessments: "assessments",
  assessmentTemplates: "assessment_templates",

  trials: "trials",
  trialFeedback: "trial_feedback",
  registrations: "registrations",
  contracts: "contracts",
  pathways: "pathways",
  playerTransitions: "player_transitions",

  safeguardingCases: "safeguarding_cases",
  documents: "documents",
  academyEvents: "academy_events",
  eventParticipants: "event_participants",

  notifications: "notifications",
  auditLogs: "audit_logs",
  integrationSyncRecords: "integration_sync_records",
  eventOutbox: "event_outbox",
  idempotencyRecords: "idempotency_records",
} as const;

export type AcademyTableName =
  (typeof ACADEMY_TABLES)[keyof typeof ACADEMY_TABLES];

/** Placeholder row shape until generated types land. */
export type Row = Record<string, unknown>;

export interface QueryResult<TRow = Row> {
  rows: TRow[];
  rowCount: number;
}

/** Minimal query surface every supported driver must provide. */
export interface SqlClient {
  query<TRow = Row>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<TRow>>;
}
