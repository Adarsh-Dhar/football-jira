/**
 * matchday-operations-incident-centre domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// ChecklistItems
export const CHECKLIST_ITEMS_STATUSES = [
  "open",
  "done",
  "blocked",
] as const;
export type ChecklistItemsStatus = (typeof CHECKLIST_ITEMS_STATUSES)[number];

export const CHECKLIST_ITEMS_STATUS_TRANSITIONS: Record<
  ChecklistItemsStatus,
  readonly string[]
> = {
  "open": ["done", "blocked"],
  "done": [],
  "blocked": ["open", "done"],
};

// EmergencyProcedures
export const EMERGENCY_PROCEDURES_STATUSES = [
  "draft",
  "approved",
  "retired",
] as const;
export type EmergencyProceduresStatus = (typeof EMERGENCY_PROCEDURES_STATUSES)[number];

export const EMERGENCY_PROCEDURES_STATUS_TRANSITIONS: Record<
  EmergencyProceduresStatus,
  readonly string[]
> = {
  "draft": ["approved", "retired"],
  "approved": ["draft", "retired"],
  "retired": ["draft", "approved"],
};

// Incidents
export const INCIDENTS_STATUSES = [
  "reported",
  "triaged",
  "resolved",
] as const;
export type IncidentsStatus = (typeof INCIDENTS_STATUSES)[number];

export const INCIDENTS_STATUS_TRANSITIONS: Record<
  IncidentsStatus,
  readonly string[]
> = {
  "reported": ["triaged", "resolved"],
  "triaged": ["reported", "resolved"],
  "resolved": [],
};

// MatchdayPlans
export const MATCHDAY_PLANS_STATUSES = [
  "draft",
  "approved",
  "live",
  "closed",
] as const;
export type MatchdayPlansStatus = (typeof MATCHDAY_PLANS_STATUSES)[number];

export const MATCHDAY_PLANS_STATUS_TRANSITIONS: Record<
  MatchdayPlansStatus,
  readonly string[]
> = {
  "draft": ["approved", "live", "closed"],
  "approved": ["draft", "live", "closed"],
  "live": ["draft", "approved", "closed"],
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
