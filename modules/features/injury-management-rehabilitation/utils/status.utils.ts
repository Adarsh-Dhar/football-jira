/**
 * Injury-management lifecycle state machines.
 *
 *   injury:              reported -> assessing -> rehabilitating
 *                        -> modified_training -> recovered
 *   assessment:          scheduled -> completed | cancelled
 *   treatment/rehab plan: draft -> active -> completed
 *   rehab session:       scheduled -> attended | missed
 *   milestone:           pending -> achieved
 *   training restriction: active -> lifted
 *   availability record: current -> superseded
 *   return-to-training:  planned -> in_progress -> completed
 *   clearance:           pending -> cleared | withheld
 *   staff assignment:    assigned -> ended
 *   report:              requested -> generated
 */
export const INJURY_STATUSES = [
  "reported",
  "assessing",
  "rehabilitating",
  "modified_training",
  "recovered",
] as const;
export type InjuryStatus = (typeof INJURY_STATUSES)[number];
export const INJURY_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  reported: ["assessing", "rehabilitating", "modified_training", "recovered"],
  assessing: ["rehabilitating", "modified_training", "recovered"],
  rehabilitating: ["modified_training", "recovered"],
  modified_training: ["rehabilitating", "recovered"],
  recovered: [],
};

export const ASSESSMENT_STATUSES = [
  "scheduled",
  "completed",
  "cancelled",
] as const;
export const ASSESSMENT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  scheduled: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const PLAN_STATUSES = ["draft", "active", "completed"] as const;
export const PLAN_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  draft: ["active", "completed"],
  active: ["completed"],
  completed: [],
};

export const REHAB_SESSION_STATUSES = [
  "scheduled",
  "attended",
  "missed",
] as const;
export const REHAB_SESSION_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  scheduled: ["attended", "missed"],
  attended: [],
  missed: [],
};

export const MILESTONE_STATUSES = ["pending", "achieved"] as const;
export const MILESTONE_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  pending: ["achieved"],
  achieved: [],
};

export const TRAINING_RESTRICTION_STATUSES = [
  "active",
  "lifted",
] as const;
export const TRAINING_RESTRICTION_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["lifted"],
  lifted: [],
};

export const AVAILABILITY_STATUSES = [
  "available",
  "restricted",
  "unavailable",
] as const;
export type AvailabilityStatus =
  (typeof AVAILABILITY_STATUSES)[number];

export const AVAILABILITY_RECORD_STATUSES = [
  "current",
  "superseded",
] as const;
export const AVAILABILITY_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  current: ["superseded"],
  superseded: [],
};

export const RETURN_TO_TRAINING_STATUSES = [
  "planned",
  "in_progress",
  "completed",
] as const;
export const RETURN_TO_TRAINING_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  planned: ["in_progress", "completed"],
  in_progress: ["completed"],
  completed: [],
};

export const CLEARANCE_STATUSES = [
  "pending",
  "cleared",
  "withheld",
] as const;
export const CLEARANCE_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  pending: ["cleared", "withheld"],
  cleared: [],
  withheld: ["pending"],
};

export const STAFF_ASSIGNMENT_STATUSES = ["assigned", "ended"] as const;
export const STAFF_ASSIGNMENT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  assigned: ["ended"],
  ended: [],
};

export const REPORT_STATUSES = ["requested", "generated"] as const;
export const REPORT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  requested: ["generated"],
  generated: [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
