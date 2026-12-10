/**
 * Status catalogues and state machines for every perf_*
 * aggregate. Transitions mirror the CHECK constraints in
 * database/migrations; terminal states reject further
 * status changes.
 */

export const GPS_IMPORT_STATUSES = [
  "pending",
  "processed",
  "failed",
] as const;

export const GPS_IMPORT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  pending: ["processed", "failed"],
  failed: ["pending", "processed"],
  processed: [],
};

export const WORKLOAD_ALERT_STATUSES = [
  "open",
  "acknowledged",
  "resolved",
] as const;

export const WORKLOAD_ALERT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  open: ["acknowledged", "resolved"],
  acknowledged: ["resolved"],
  resolved: [],
};

export const FITNESS_TEST_STATUSES = [
  "planned",
  "completed",
  "cancelled",
] as const;

export const FITNESS_TEST_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  planned: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const PROGRAMME_STATUSES = [
  "draft",
  "active",
  "completed",
] as const;

export const PROGRAMME_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  draft: ["active"],
  active: ["completed"],
  completed: [],
};

export const OBJECTIVE_STATUSES = [
  "active",
  "achieved",
  "dropped",
] as const;

export const OBJECTIVE_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["achieved", "dropped"],
  achieved: [],
  dropped: [],
};

export const REVIEW_MEETING_STATUSES = [
  "scheduled",
  "held",
] as const;

export const REVIEW_MEETING_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  scheduled: ["held"],
  held: [],
};

export const RECOVERY_ACTIVITY_STATUSES = [
  "scheduled",
  "done",
  "skipped",
] as const;

export const RECOVERY_ACTIVITY_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  scheduled: ["done", "skipped"],
  done: [],
  skipped: [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
