/**
 * recruitment-scouting-talent-identification domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Approvals
export const APPROVALS_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;
export type ApprovalsStatus = (typeof APPROVALS_STATUSES)[number];

export const APPROVALS_STATUS_TRANSITIONS: Record<
  ApprovalsStatus,
  readonly string[]
> = {
  "pending": ["approved", "rejected"],
  "approved": ["pending", "rejected"],
  "rejected": [],
};

// DueDiligence
export const DUE_DILIGENCE_STATUSES = [
  "open",
  "cleared",
  "flagged",
] as const;
export type DueDiligenceStatus = (typeof DUE_DILIGENCE_STATUSES)[number];

export const DUE_DILIGENCE_STATUS_TRANSITIONS: Record<
  DueDiligenceStatus,
  readonly string[]
> = {
  "open": ["cleared", "flagged"],
  "cleared": ["open", "flagged"],
  "flagged": ["open", "cleared"],
};

// MedicalRequests
export const MEDICAL_REQUESTS_STATUSES = [
  "requested",
  "scheduled",
  "completed",
] as const;
export type MedicalRequestsStatus = (typeof MEDICAL_REQUESTS_STATUSES)[number];

export const MEDICAL_REQUESTS_STATUS_TRANSITIONS: Record<
  MedicalRequestsStatus,
  readonly string[]
> = {
  "requested": ["scheduled", "completed"],
  "scheduled": ["requested", "completed"],
  "completed": [],
};

// Meetings
export const MEETINGS_STATUSES = [
  "scheduled",
  "held",
  "cancelled",
] as const;
export type MeetingsStatus = (typeof MEETINGS_STATUSES)[number];

export const MEETINGS_STATUS_TRANSITIONS: Record<
  MeetingsStatus,
  readonly string[]
> = {
  "scheduled": ["held", "cancelled"],
  "held": ["scheduled", "cancelled"],
  "cancelled": [],
};

// Reports
export const REPORTS_STATUSES = [
  "requested",
  "ready",
] as const;
export type ReportsStatus = (typeof REPORTS_STATUSES)[number];

export const REPORTS_STATUS_TRANSITIONS: Record<
  ReportsStatus,
  readonly string[]
> = {
  "requested": ["ready"],
  "ready": ["requested"],
};

// ScoutingAssignments
export const SCOUTING_ASSIGNMENTS_STATUSES = [
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type ScoutingAssignmentsStatus = (typeof SCOUTING_ASSIGNMENTS_STATUSES)[number];

export const SCOUTING_ASSIGNMENTS_STATUS_TRANSITIONS: Record<
  ScoutingAssignmentsStatus,
  readonly string[]
> = {
  "assigned": ["in_progress", "completed", "cancelled"],
  "in_progress": ["completed", "cancelled"],
  "completed": [],
  "cancelled": [],
};

// ScoutingReports
export const SCOUTING_REPORTS_STATUSES = [
  "draft",
  "submitted",
] as const;
export type ScoutingReportsStatus = (typeof SCOUTING_REPORTS_STATUSES)[number];

export const SCOUTING_REPORTS_STATUS_TRANSITIONS: Record<
  ScoutingReportsStatus,
  readonly string[]
> = {
  "draft": ["submitted"],
  // A submitted report is locked: reviewers read it, nobody edits it.
  "submitted": [],
};

// Shortlists
export const SHORTLISTS_STATUSES = [
  "open",
  "closed",
] as const;
export type ShortlistsStatus = (typeof SHORTLISTS_STATUSES)[number];

export const SHORTLISTS_STATUS_TRANSITIONS: Record<
  ShortlistsStatus,
  readonly string[]
> = {
  "open": ["closed"],
  "closed": [],
};

// Targets
export const TARGETS_STATUSES = [
  "discovered",
  "monitoring",
  "shortlisted",
  "rejected",
  "signed",
] as const;
export type TargetsStatus = (typeof TARGETS_STATUSES)[number];

export const TARGETS_STATUS_TRANSITIONS: Record<
  TargetsStatus,
  readonly string[]
> = {
  "discovered": ["monitoring", "shortlisted", "rejected", "signed"],
  "monitoring": ["discovered", "shortlisted", "rejected", "signed"],
  "shortlisted": ["discovered", "monitoring", "rejected", "signed"],
  "rejected": [],
  "signed": ["discovered", "monitoring", "shortlisted", "rejected"],
};

// Trials
export const TRIALS_STATUSES = [
  "planned",
  "active",
  "completed",
] as const;
export type TrialsStatus = (typeof TRIALS_STATUSES)[number];

export const TRIALS_STATUS_TRANSITIONS: Record<
  TrialsStatus,
  readonly string[]
> = {
  "planned": ["active", "completed"],
  "active": ["planned", "completed"],
  "completed": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
