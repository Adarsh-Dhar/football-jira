/**
 * security-safety-risk-management domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// AccessPasses
export const ACCESS_PASSES_STATUSES = [
  "requested",
  "approved",
  "revoked",
] as const;
export type AccessPassesStatus = (typeof ACCESS_PASSES_STATUSES)[number];

export const ACCESS_PASSES_STATUS_TRANSITIONS: Record<
  AccessPassesStatus,
  readonly string[]
> = {
  "requested": ["approved", "revoked"],
  "approved": ["requested", "revoked"],
  "revoked": ["requested", "approved"],
};

// Incidents
export const INCIDENTS_STATUSES = [
  "reported",
  "investigating",
  "closed",
] as const;
export type IncidentsStatus = (typeof INCIDENTS_STATUSES)[number];

export const INCIDENTS_STATUS_TRANSITIONS: Record<
  IncidentsStatus,
  readonly string[]
> = {
  "reported": ["investigating", "closed"],
  "investigating": ["reported", "closed"],
  "closed": [],
};

// Inspections
export const INSPECTIONS_STATUSES = [
  "scheduled",
  "passed",
  "failed",
] as const;
export type InspectionsStatus = (typeof INSPECTIONS_STATUSES)[number];

export const INSPECTIONS_STATUS_TRANSITIONS: Record<
  InspectionsStatus,
  readonly string[]
> = {
  "scheduled": ["passed", "failed"],
  "passed": ["scheduled", "failed"],
  "failed": [],
};

// Procedures
export const PROCEDURES_STATUSES = [
  "draft",
  "approved",
  "retired",
] as const;
export type ProceduresStatus = (typeof PROCEDURES_STATUSES)[number];

export const PROCEDURES_STATUS_TRANSITIONS: Record<
  ProceduresStatus,
  readonly string[]
> = {
  "draft": ["approved", "retired"],
  "approved": ["draft", "retired"],
  "retired": ["draft", "approved"],
};

// Risks
export const RISKS_STATUSES = [
  "open",
  "mitigated",
  "closed",
] as const;
export type RisksStatus = (typeof RISKS_STATUSES)[number];

export const RISKS_STATUS_TRANSITIONS: Record<
  RisksStatus,
  readonly string[]
> = {
  "open": ["mitigated", "closed"],
  "mitigated": ["open", "closed"],
  "closed": [],
};

// SecurityPlans
export const SECURITY_PLANS_STATUSES = [
  "draft",
  "approved",
] as const;
export type SecurityPlansStatus = (typeof SECURITY_PLANS_STATUSES)[number];

export const SECURITY_PLANS_STATUS_TRANSITIONS: Record<
  SecurityPlansStatus,
  readonly string[]
> = {
  "draft": ["approved"],
  "approved": ["draft"],
};

// Visitors
export const VISITORS_STATUSES = [
  "expected",
  "checked_in",
  "checked_out",
] as const;
export type VisitorsStatus = (typeof VISITORS_STATUSES)[number];

export const VISITORS_STATUS_TRANSITIONS: Record<
  VisitorsStatus,
  readonly string[]
> = {
  "expected": ["checked_in", "checked_out"],
  "checked_in": ["expected", "checked_out"],
  "checked_out": ["expected", "checked_in"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
