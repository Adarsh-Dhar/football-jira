/**
 * player-discipline-fines-behaviour-management domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Appeals
export const APPEALS_STATUSES = [
  "submitted",
  "under_review",
  "upheld",
  "overturned",
] as const;
export type AppealsStatus = (typeof APPEALS_STATUSES)[number];

export const APPEALS_STATUS_TRANSITIONS: Record<
  AppealsStatus,
  readonly string[]
> = {
  "submitted": ["under_review", "upheld", "overturned"],
  "under_review": ["submitted", "upheld", "overturned"],
  "upheld": ["submitted", "under_review", "overturned"],
  "overturned": ["submitted", "under_review", "upheld"],
};

// Categories
export const CATEGORIES_STATUSES = [
  "active",
  "retired",
] as const;
export type CategoriesStatus = (typeof CATEGORIES_STATUSES)[number];

export const CATEGORIES_STATUS_TRANSITIONS: Record<
  CategoriesStatus,
  readonly string[]
> = {
  "active": ["retired"],
  "retired": ["active"],
};

// Exemptions
export const EXEMPTIONS_STATUSES = [
  "requested",
  "approved",
  "rejected",
] as const;
export type ExemptionsStatus = (typeof EXEMPTIONS_STATUSES)[number];

export const EXEMPTIONS_STATUS_TRANSITIONS: Record<
  ExemptionsStatus,
  readonly string[]
> = {
  "requested": ["approved", "rejected"],
  "approved": ["requested", "rejected"],
  "rejected": [],
};

// Incidents
export const INCIDENTS_STATUSES = [
  "reported",
  "under_review",
  "sanction_proposed",
  "closed",
] as const;
export type IncidentsStatus = (typeof INCIDENTS_STATUSES)[number];

export const INCIDENTS_STATUS_TRANSITIONS: Record<
  IncidentsStatus,
  readonly string[]
> = {
  "reported": ["under_review", "sanction_proposed", "closed"],
  "under_review": ["reported", "sanction_proposed", "closed"],
  "sanction_proposed": ["reported", "under_review", "closed"],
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
  "draft": ["draft", "active", "retired"],
  "active": ["draft", "retired"],
  "retired": ["draft", "active"],
};

// Reports
export const REPORTS_STATUSES = [
  "requested",
  "generated",
] as const;
export type ReportsStatus = (typeof REPORTS_STATUSES)[number];

export const REPORTS_STATUS_TRANSITIONS: Record<
  ReportsStatus,
  readonly string[]
> = {
  "requested": ["generated"],
  "generated": ["requested"],
};

// Sanctions
export const SANCTIONS_STATUSES = [
  "proposed",
  "approved",
  "notified",
  "paid",
  "disputed",
  "waived",
] as const;
export type SanctionsStatus = (typeof SANCTIONS_STATUSES)[number];

export const SANCTIONS_STATUS_TRANSITIONS: Record<
  SanctionsStatus,
  readonly string[]
> = {
  "proposed": ["approved", "notified", "paid", "disputed", "waived"],
  "approved": ["proposed", "notified", "paid", "disputed", "waived"],
  "notified": ["proposed", "approved", "paid", "disputed", "waived"],
  "paid": ["proposed", "approved", "notified", "disputed", "waived"],
  "disputed": ["proposed", "approved", "notified", "paid", "waived"],
  "waived": ["proposed", "approved", "notified", "paid", "disputed"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
