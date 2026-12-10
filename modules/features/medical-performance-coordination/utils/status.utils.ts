/**
 * Medical-performance domain state machines. Every status
 * list mirrors the CHECK constraints in the medp_* migrations
 * - keep them in sync.
 */

export const APPOINTMENT_STATUSES = [
  "scheduled",
  "completed",
  "cancelled",
  "no_show",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_STATUS_TRANSITIONS: Record<
  AppointmentStatus,
  readonly AppointmentStatus[]
> = {
  scheduled: ["completed", "cancelled", "no_show"],
  completed: [],
  cancelled: [],
  no_show: [],
};

export function canTransitionAppointment(
  from: string,
  to: string,
): boolean {
  const allowed = APPOINTMENT_STATUS_TRANSITIONS[from as AppointmentStatus];
  return allowed !== undefined && allowed.includes(to as AppointmentStatus);
}

export const AVAILABILITY_FEED_STATUSES = [
  "received",
  "applied",
  "rejected",
] as const;

export type AvailabilityFeedStatus =
  (typeof AVAILABILITY_FEED_STATUSES)[number];

export const AVAILABILITY_FEED_STATUS_TRANSITIONS: Record<
  AvailabilityFeedStatus,
  readonly AvailabilityFeedStatus[]
> = {
  received: ["applied", "rejected"],
  applied: [],
  rejected: [],
};

export const CLEARANCE_REQUEST_STATUSES = [
  "requested",
  "scheduled",
  "completed",
  "cancelled",
] as const;

export type ClearanceRequestStatus =
  (typeof CLEARANCE_REQUEST_STATUSES)[number];

export const CLEARANCE_REQUEST_STATUS_TRANSITIONS: Record<
  ClearanceRequestStatus,
  readonly ClearanceRequestStatus[]
> = {
  requested: ["scheduled", "cancelled"],
  scheduled: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const SCREENING_SCHEDULE_STATUSES = [
  "planned",
  "completed",
  "cancelled",
] as const;

export type ScreeningScheduleStatus =
  (typeof SCREENING_SCHEDULE_STATUSES)[number];

export const SCREENING_SCHEDULE_STATUS_TRANSITIONS: Record<
  ScreeningScheduleStatus,
  readonly ScreeningScheduleStatus[]
> = {
  planned: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const MATCHDAY_COVER_STATUSES = [
  "requested",
  "confirmed",
] as const;

export type MatchdayCoverStatus =
  (typeof MATCHDAY_COVER_STATUSES)[number];

export const MATCHDAY_COVER_STATUS_TRANSITIONS: Record<
  MatchdayCoverStatus,
  readonly MatchdayCoverStatus[]
> = {
  requested: ["confirmed"],
  confirmed: [],
};

export const TREATMENT_ROOM_STATUSES = ["booked", "released"] as const;

export type TreatmentRoomStatus =
  (typeof TREATMENT_ROOM_STATUSES)[number];

export const TREATMENT_ROOM_STATUS_TRANSITIONS: Record<
  TreatmentRoomStatus,
  readonly TreatmentRoomStatus[]
> = {
  booked: ["released"],
  released: [],
};

export const SYSTEM_LINK_STATUSES = ["active", "revoked"] as const;

export type SystemLinkStatus = (typeof SYSTEM_LINK_STATUSES)[number];

export const SYSTEM_LINK_STATUS_TRANSITIONS: Record<
  SystemLinkStatus,
  readonly SystemLinkStatus[]
> = {
  active: ["revoked"],
  revoked: [],
};

export const COORDINATION_TASK_STATUSES = ["open", "done"] as const;

export type CoordinationTaskStatus =
  (typeof COORDINATION_TASK_STATUSES)[number];

export const COORDINATION_TASK_STATUS_TRANSITIONS: Record<
  CoordinationTaskStatus,
  readonly CoordinationTaskStatus[]
> = {
  open: ["done"],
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
