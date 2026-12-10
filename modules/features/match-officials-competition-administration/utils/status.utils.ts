/**
 * match-officials-competition-administration domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// AdminReports
export const ADMIN_REPORTS_STATUSES = [
  "requested",
  "generated",
] as const;
export type AdminReportsStatus = (typeof ADMIN_REPORTS_STATUSES)[number];

export const ADMIN_REPORTS_STATUS_TRANSITIONS: Record<
  AdminReportsStatus,
  readonly string[]
> = {
  "requested": ["generated"],
  "generated": ["requested"],
};

// AppealDeadlines
export const APPEAL_DEADLINES_STATUSES = [
  "open",
  "submitted",
  "expired",
] as const;
export type AppealDeadlinesStatus = (typeof APPEAL_DEADLINES_STATUSES)[number];

export const APPEAL_DEADLINES_STATUS_TRANSITIONS: Record<
  AppealDeadlinesStatus,
  readonly string[]
> = {
  "open": ["submitted", "expired"],
  "submitted": ["open", "expired"],
  "expired": [],
};

// CompetitionRegistrations
export const COMPETITION_REGISTRATIONS_STATUSES = [
  "pending",
  "submitted",
  "accepted",
  "rejected",
] as const;
export type CompetitionRegistrationsStatus = (typeof COMPETITION_REGISTRATIONS_STATUSES)[number];

export const COMPETITION_REGISTRATIONS_STATUS_TRANSITIONS: Record<
  CompetitionRegistrationsStatus,
  readonly string[]
> = {
  "pending": ["submitted", "accepted", "rejected"],
  "submitted": ["pending", "accepted", "rejected"],
  "accepted": ["pending", "submitted", "rejected"],
  "rejected": [],
};

// CompetitionRules
export const COMPETITION_RULES_STATUSES = [
  "draft",
  "active",
  "superseded",
] as const;
export type CompetitionRulesStatus = (typeof COMPETITION_RULES_STATUSES)[number];

export const COMPETITION_RULES_STATUS_TRANSITIONS: Record<
  CompetitionRulesStatus,
  readonly string[]
> = {
  "draft": ["active", "superseded"],
  "active": ["draft", "superseded"],
  "superseded": ["draft", "active"],
};

// Deadlines
export const DEADLINES_STATUSES = [
  "upcoming",
  "done",
  "missed",
] as const;
export type DeadlinesStatus = (typeof DEADLINES_STATUSES)[number];

export const DEADLINES_STATUS_TRANSITIONS: Record<
  DeadlinesStatus,
  readonly string[]
> = {
  "upcoming": ["done", "missed"],
  "done": [],
  "missed": ["upcoming", "done"],
};

// DisciplinaryNotices
export const DISCIPLINARY_NOTICES_STATUSES = [
  "received",
  "acknowledged",
  "appealed",
  "closed",
] as const;
export type DisciplinaryNoticesStatus = (typeof DISCIPLINARY_NOTICES_STATUSES)[number];

export const DISCIPLINARY_NOTICES_STATUS_TRANSITIONS: Record<
  DisciplinaryNoticesStatus,
  readonly string[]
> = {
  "received": ["acknowledged", "appealed", "closed"],
  "acknowledged": ["received", "appealed", "closed"],
  "appealed": ["received", "acknowledged", "closed"],
  "closed": [],
};

// EligibilityChecks
export const ELIGIBILITY_CHECKS_STATUSES = [
  "pending",
  "eligible",
  "ineligible",
] as const;
export type EligibilityChecksStatus = (typeof ELIGIBILITY_CHECKS_STATUSES)[number];

export const ELIGIBILITY_CHECKS_STATUS_TRANSITIONS: Record<
  EligibilityChecksStatus,
  readonly string[]
> = {
  "pending": ["eligible", "ineligible"],
  "eligible": ["pending", "ineligible"],
  "ineligible": ["pending", "eligible"],
};

// MatchDocuments
export const MATCH_DOCUMENTS_STATUSES = [
  "draft",
  "submitted",
] as const;
export type MatchDocumentsStatus = (typeof MATCH_DOCUMENTS_STATUSES)[number];

export const MATCH_DOCUMENTS_STATUS_TRANSITIONS: Record<
  MatchDocumentsStatus,
  readonly string[]
> = {
  "draft": ["submitted"],
  "submitted": ["draft"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
