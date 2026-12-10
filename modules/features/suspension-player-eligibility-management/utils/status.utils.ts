/**
 * Eligibility-module lifecycle state machines.
 *
 * Threshold rules:   draft -> active -> superseded
 * Suspensions:       pending -> active -> served | overturned
 * Appeals:           open -> upheld | rejected
 * Eligibility checks: eligible | ineligible | warning (result states)
 * Internal restrictions: active -> lifted
 * Squad alerts:      open -> acknowledged -> resolved
 * Reports:           requested -> generated
 */
export const THRESHOLD_RULE_STATUSES = [
  "draft",
  "active",
  "superseded",
  "rejected",
] as const;

export const THRESHOLD_RULE_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  draft: ["active", "rejected"],
  active: ["superseded"],
  superseded: [],
  rejected: [],
};

export const SUSPENSION_STATUSES = [
  "pending",
  "active",
  "served",
  "overturned",
] as const;

export const SUSPENSION_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  pending: ["active", "overturned"],
  active: ["served", "overturned"],
  served: [],
  overturned: [],
};

export const APPEAL_STATUSES = ["open", "upheld", "rejected"] as const;

export const APPEAL_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  open: ["upheld", "rejected"],
  upheld: [],
  rejected: [],
};

export const ELIGIBILITY_CHECK_STATUSES = [
  "eligible",
  "ineligible",
  "warning",
] as const;

export const INTERNAL_RESTRICTION_STATUSES = [
  "active",
  "lifted",
] as const;

export const INTERNAL_RESTRICTION_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["lifted"],
  lifted: [],
};

export const INTERNAL_RESTRICTION_APPROVAL_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;

export const SQUAD_ALERT_STATUSES = [
  "open",
  "acknowledged",
  "resolved",
] as const;

export const SQUAD_ALERT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  open: ["acknowledged", "resolved"],
  acknowledged: ["resolved", "open"],
  resolved: [],
};

export const REPORT_STATUSES = ["requested", "generated"] as const;

export const REPORT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  requested: ["generated"],
  generated: [],
};

export const CARD_TYPES = ["yellow", "red", "second_yellow"] as const;

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}

export function canTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  return isValidTransition(transitions, from, to);
}
