/**
 * Coaching & training lifecycle state machines. Values mirror
 * the CHECK constraints in the coach_* migrations.
 */

export const SESSION_STATUSES = [
  "planned",
  "completed",
  "cancelled",
] as const;

export type SessionStatus = (typeof SESSION_STATUSES)[number];

/**
 *   planned   -> completed | cancelled
 *   completed -> (terminal)
 *   cancelled -> planned (reinstated)
 */
export const SESSION_STATUS_TRANSITIONS: Record<
  SessionStatus,
  readonly SessionStatus[]
> = {
  planned: ["completed", "cancelled"],
  completed: [],
  cancelled: ["planned"],
};

export function canTransitionSession(
  from: string,
  to: string,
): boolean {
  const allowed = SESSION_STATUS_TRANSITIONS[from as SessionStatus];
  return allowed !== undefined && allowed.includes(to as SessionStatus);
}

export const SESSION_PLAN_STATUSES = ["draft", "approved"] as const;

/**
 * Session plans only have draft/approved in the schema; the
 * approve/reject endpoints are decision actions on drafts.
 */
export const SESSION_PLAN_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  draft: ["approved"],
  approved: [],
};

export const DRILL_STATUSES = ["active", "retired"] as const;

export const DRILL_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["retired"],
  retired: ["active"],
};

export const ATTENDANCE_STATUSES = [
  "expected",
  "present",
  "absent",
  "late",
  "excused",
] as const;

export const TRAINING_GROUP_STATUSES = ["active", "archived"] as const;

export const TRAINING_GROUP_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["archived"],
  archived: ["active"],
};

export const COACH_ASSIGNMENT_STATUSES = [
  "assigned",
  "confirmed",
  "declined",
] as const;

/**
 *   assigned  -> confirmed | declined
 *   confirmed -> declined
 *   declined  -> assigned (re-offered)
 */
export const COACH_ASSIGNMENT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  assigned: ["confirmed", "declined"],
  confirmed: ["declined"],
  declined: ["assigned"],
};

export const DEVELOPMENT_OBJECTIVE_STATUSES = [
  "active",
  "achieved",
  "dropped",
] as const;

export const DEVELOPMENT_OBJECTIVE_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["achieved", "dropped"],
  achieved: [],
  dropped: [],
};

export const TRAINING_PROGRAMME_STATUSES = [
  "draft",
  "active",
  "completed",
] as const;

/**
 *   draft     -> active | completed
 *   active    -> completed
 *   completed -> (terminal)
 */
export const TRAINING_PROGRAMME_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  draft: ["active", "completed"],
  active: ["completed"],
  completed: [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
