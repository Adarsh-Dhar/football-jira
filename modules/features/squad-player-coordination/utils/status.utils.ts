/**
 * Squad & player coordination domain state machines.
 *
 * Mirrors the CHECK constraints in migrations 001-005 and the
 * approve/reject workflow on squad_selections.
 */

export const PLAYER_STATUSES = [
  "active",
  "on_loan",
  "inactive",
  "departed",
] as const;

export type PlayerStatus = (typeof PLAYER_STATUSES)[number];

export const PLAYER_STATUS_TRANSITIONS: Record<
  PlayerStatus,
  readonly PlayerStatus[]
> = {
  active: ["on_loan", "inactive", "departed"],
  on_loan: ["active", "inactive", "departed"],
  inactive: ["active", "on_loan", "departed"],
  departed: [],
};

export const SQUAD_STATUSES = ["active", "archived"] as const;

export const SQUAD_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["archived"],
  archived: [],
};

export const MEMBERSHIP_STATUSES = ["active", "ended"] as const;

export const MEMBERSHIP_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["ended"],
  ended: ["active"],
};

export const AVAILABILITY_RECORD_STATUSES = [
  "current",
  "superseded",
] as const;

/**
 * Authorised availability signals written into
 * squad_availability.availability_status by this module and by
 * the injury/suspension/contracts consumers.
 */
export const AVAILABILITY_STATUSES = [
  "available",
  "restricted",
  "unavailable",
] as const;

/** Availability signals that block squad selection. */
export const UNSELECTABLE_AVAILABILITY = ["unavailable"] as const;

/** Signals that require selector attention but do not block. */
export const REVIEW_AVAILABILITY = ["restricted"] as const;

export const SELECTION_STATUSES = [
  "proposed",
  "confirmed",
  "rejected",
] as const;

export const SELECTION_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  proposed: ["confirmed", "rejected"],
  confirmed: [],
  rejected: [],
};

export const SELECTION_TYPES = [
  "starter",
  "substitute",
  "bench",
  "reserve",
] as const;

export const ONBOARDING_TASK_STATUSES = [
  "open",
  "done",
  "blocked",
] as const;

export const ONBOARDING_TASK_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  open: ["done", "blocked"],
  blocked: ["open", "done"],
  done: ["open"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
