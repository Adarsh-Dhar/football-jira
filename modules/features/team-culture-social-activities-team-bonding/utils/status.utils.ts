/**
 * team-culture-social-activities-team-bonding domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Celebrations
export const CELEBRATIONS_STATUSES = [
  "planned",
  "done",
] as const;
export type CelebrationsStatus = (typeof CELEBRATIONS_STATUSES)[number];

export const CELEBRATIONS_STATUS_TRANSITIONS: Record<
  CelebrationsStatus,
  readonly string[]
> = {
  "planned": ["done"],
  "done": [],
};

// DinnerPlans
export const DINNER_PLANS_STATUSES = [
  "draft",
  "booked",
  "done",
] as const;
export type DinnerPlansStatus = (typeof DINNER_PLANS_STATUSES)[number];

export const DINNER_PLANS_STATUS_TRANSITIONS: Record<
  DinnerPlansStatus,
  readonly string[]
> = {
  "draft": ["booked", "done"],
  "booked": ["draft", "done"],
  "done": [],
};

// Events
export const EVENTS_STATUSES = [
  "planned",
  "confirmed",
  "completed",
  "cancelled",
] as const;
export type EventsStatus = (typeof EVENTS_STATUSES)[number];

export const EVENTS_STATUS_TRANSITIONS: Record<
  EventsStatus,
  readonly string[]
> = {
  "planned": ["confirmed", "completed", "cancelled"],
  "confirmed": ["planned", "completed", "cancelled"],
  "completed": [],
  "cancelled": [],
};

// Rsvps
export const RSVPS_STATUSES = [
  "invited",
  "accepted",
  "declined",
  "cancelled",
] as const;
export type RsvpsStatus = (typeof RSVPS_STATUSES)[number];

export const RSVPS_STATUS_TRANSITIONS: Record<
  RsvpsStatus,
  readonly string[]
> = {
  "invited": ["accepted", "declined", "cancelled"],
  "accepted": ["invited", "declined", "cancelled"],
  "declined": ["invited", "accepted", "cancelled"],
  "cancelled": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
