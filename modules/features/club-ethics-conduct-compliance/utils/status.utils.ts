/**
 * club-ethics-conduct-compliance domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// AuditActions
export const AUDIT_ACTIONS_STATUSES = [
  "open",
  "in_progress",
  "done",
] as const;
export type AuditActionsStatus = (typeof AUDIT_ACTIONS_STATUSES)[number];

export const AUDIT_ACTIONS_STATUS_TRANSITIONS: Record<
  AuditActionsStatus,
  readonly string[]
> = {
  "open": ["in_progress", "done"],
  "in_progress": ["open", "done"],
  "done": [],
};

// Audits
export const AUDITS_STATUSES = [
  "planned",
  "in_progress",
  "complete",
] as const;
export type AuditsStatus = (typeof AUDITS_STATUSES)[number];

export const AUDITS_STATUS_TRANSITIONS: Record<
  AuditsStatus,
  readonly string[]
> = {
  "planned": ["in_progress", "complete"],
  "in_progress": ["planned", "complete"],
  "complete": ["planned", "in_progress"],
};

// Declarations
export const DECLARATIONS_STATUSES = [
  "submitted",
  "under_review",
  "cleared",
  "escalated",
] as const;
export type DeclarationsStatus = (typeof DECLARATIONS_STATUSES)[number];

export const DECLARATIONS_STATUS_TRANSITIONS: Record<
  DeclarationsStatus,
  readonly string[]
> = {
  "submitted": ["under_review", "cleared", "escalated"],
  "under_review": ["submitted", "cleared", "escalated"],
  "cleared": ["submitted", "under_review", "escalated"],
  "escalated": ["submitted", "under_review", "cleared"],
};

// GiftsHospitality
export const GIFTS_HOSPITALITY_STATUSES = [
  "disclosed",
  "approved",
  "rejected",
] as const;
export type GiftsHospitalityStatus = (typeof GIFTS_HOSPITALITY_STATUSES)[number];

export const GIFTS_HOSPITALITY_STATUS_TRANSITIONS: Record<
  GiftsHospitalityStatus,
  readonly string[]
> = {
  "disclosed": ["approved", "rejected"],
  "approved": ["disclosed", "rejected"],
  "rejected": [],
};

// IntegrityReports
export const INTEGRITY_REPORTS_STATUSES = [
  "reported",
  "reviewing",
  "escalated",
  "closed",
] as const;
export type IntegrityReportsStatus = (typeof INTEGRITY_REPORTS_STATUSES)[number];

export const INTEGRITY_REPORTS_STATUS_TRANSITIONS: Record<
  IntegrityReportsStatus,
  readonly string[]
> = {
  "reported": ["reviewing", "escalated", "closed"],
  "reviewing": ["reported", "escalated", "closed"],
  "escalated": ["reported", "reviewing", "closed"],
  "closed": [],
};

// Investigations
export const INVESTIGATIONS_STATUSES = [
  "open",
  "in_progress",
  "closed",
] as const;
export type InvestigationsStatus = (typeof INVESTIGATIONS_STATUSES)[number];

export const INVESTIGATIONS_STATUS_TRANSITIONS: Record<
  InvestigationsStatus,
  readonly string[]
> = {
  "open": ["in_progress", "closed"],
  "in_progress": ["open", "closed"],
  "closed": [],
};

// Policies
export const POLICIES_STATUSES = [
  "draft",
  "active",
  "retired",
] as const;
export type PoliciesStatus = (typeof POLICIES_STATUSES)[number];

export const POLICIES_STATUS_TRANSITIONS: Record<
  PoliciesStatus,
  readonly string[]
> = {
  "draft": ["active", "retired"],
  "active": ["draft", "retired"],
  "retired": ["draft", "active"],
};

// SafeguardingCases
export const SAFEGUARDING_CASES_STATUSES = [
  "reported",
  "triaged",
  "open",
  "closed",
] as const;
export type SafeguardingCasesStatus = (typeof SAFEGUARDING_CASES_STATUSES)[number];

export const SAFEGUARDING_CASES_STATUS_TRANSITIONS: Record<
  SafeguardingCasesStatus,
  readonly string[]
> = {
  "reported": ["triaged", "open", "closed"],
  "triaged": ["reported", "open", "closed"],
  "open": ["reported", "triaged", "closed"],
  "closed": [],
};

// TrainingCourses
export const TRAINING_COURSES_STATUSES = [
  "draft",
  "active",
  "retired",
] as const;
export type TrainingCoursesStatus = (typeof TRAINING_COURSES_STATUSES)[number];

export const TRAINING_COURSES_STATUS_TRANSITIONS: Record<
  TrainingCoursesStatus,
  readonly string[]
> = {
  "draft": ["active", "retired"],
  "active": ["draft", "retired"],
  "retired": ["draft", "active"],
};

// WhistleblowingReports
export const WHISTLEBLOWING_REPORTS_STATUSES = [
  "received",
  "triaged",
  "investigating",
  "closed",
] as const;
export type WhistleblowingReportsStatus = (typeof WHISTLEBLOWING_REPORTS_STATUSES)[number];

export const WHISTLEBLOWING_REPORTS_STATUS_TRANSITIONS: Record<
  WhistleblowingReportsStatus,
  readonly string[]
> = {
  "received": ["triaged", "investigating", "closed"],
  "triaged": ["received", "investigating", "closed"],
  "investigating": ["received", "triaged", "closed"],
  "closed": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
