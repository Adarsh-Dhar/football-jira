/**
 * club-structure-hierarchy-governance domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// BoardReports
export const BOARD_REPORTS_STATUSES = [
  "draft",
  "final",
] as const;
export type BoardReportsStatus = (typeof BOARD_REPORTS_STATUSES)[number];

export const BOARD_REPORTS_STATUS_TRANSITIONS: Record<
  BoardReportsStatus,
  readonly string[]
> = {
  "draft": ["final"],
  "final": ["draft"],
};

// Delegations
export const DELEGATIONS_STATUSES = [
  "active",
  "expired",
  "revoked",
] as const;
export type DelegationsStatus = (typeof DELEGATIONS_STATUSES)[number];

export const DELEGATIONS_STATUS_TRANSITIONS: Record<
  DelegationsStatus,
  readonly string[]
> = {
  "active": ["expired", "revoked"],
  "expired": [],
  "revoked": ["active", "expired"],
};

// GovernanceCalendar
export const GOVERNANCE_CALENDAR_STATUSES = [
  "upcoming",
  "done",
  "overdue",
] as const;
export type GovernanceCalendarStatus = (typeof GOVERNANCE_CALENDAR_STATUSES)[number];

export const GOVERNANCE_CALENDAR_STATUS_TRANSITIONS: Record<
  GovernanceCalendarStatus,
  readonly string[]
> = {
  "upcoming": ["done", "overdue"],
  "done": [],
  "overdue": ["upcoming", "done"],
};

// OrganisationUnits
export const ORGANISATION_UNITS_STATUSES = [
  "active",
  "archived",
] as const;
export type OrganisationUnitsStatus = (typeof ORGANISATION_UNITS_STATUSES)[number];

export const ORGANISATION_UNITS_STATUS_TRANSITIONS: Record<
  OrganisationUnitsStatus,
  readonly string[]
> = {
  "active": ["archived"],
  "archived": [],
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

// RoleAssignments
export const ROLE_ASSIGNMENTS_STATUSES = [
  "active",
  "ended",
] as const;
export type RoleAssignmentsStatus = (typeof ROLE_ASSIGNMENTS_STATUSES)[number];

export const ROLE_ASSIGNMENTS_STATUS_TRANSITIONS: Record<
  RoleAssignmentsStatus,
  readonly string[]
> = {
  "active": ["ended"],
  "ended": [],
};

// Roles
export const ROLES_STATUSES = [
  "active",
  "retired",
] as const;
export type RolesStatus = (typeof ROLES_STATUSES)[number];

export const ROLES_STATUS_TRANSITIONS: Record<
  RolesStatus,
  readonly string[]
> = {
  "active": ["retired"],
  "retired": ["active"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
