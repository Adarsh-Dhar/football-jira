/**
 * media-communications-management domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Accreditations
export const ACCREDITATIONS_STATUSES = [
  "applied",
  "approved",
  "declined",
] as const;
export type AccreditationsStatus = (typeof ACCREDITATIONS_STATUSES)[number];

export const ACCREDITATIONS_STATUS_TRANSITIONS: Record<
  AccreditationsStatus,
  readonly string[]
> = {
  "applied": ["approved", "declined"],
  "approved": ["applied", "declined"],
  "declined": ["applied", "approved"],
};

// MediaRequests
export const MEDIA_REQUESTS_STATUSES = [
  "received",
  "approved",
  "declined",
] as const;
export type MediaRequestsStatus = (typeof MEDIA_REQUESTS_STATUSES)[number];

export const MEDIA_REQUESTS_STATUS_TRANSITIONS: Record<
  MediaRequestsStatus,
  readonly string[]
> = {
  "received": ["approved", "declined"],
  "approved": ["received", "declined"],
  "declined": ["received", "approved"],
};

// PressConferences
export const PRESS_CONFERENCES_STATUSES = [
  "scheduled",
  "held",
  "cancelled",
] as const;
export type PressConferencesStatus = (typeof PRESS_CONFERENCES_STATUSES)[number];

export const PRESS_CONFERENCES_STATUS_TRANSITIONS: Record<
  PressConferencesStatus,
  readonly string[]
> = {
  "scheduled": ["held", "cancelled"],
  "held": ["scheduled", "cancelled"],
  "cancelled": [],
};

// Statements
export const STATEMENTS_STATUSES = [
  "draft",
  "legal_review",
  "approved",
  "released",
] as const;
export type StatementsStatus = (typeof STATEMENTS_STATUSES)[number];

export const STATEMENTS_STATUS_TRANSITIONS: Record<
  StatementsStatus,
  readonly string[]
> = {
  "draft": ["legal_review", "approved", "released"],
  "legal_review": ["draft", "approved", "released"],
  "approved": ["draft", "legal_review", "released"],
  "released": ["draft", "legal_review", "approved"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
