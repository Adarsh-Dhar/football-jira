/**
 * travel-accommodation-relocation domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Accommodations
export const ACCOMMODATIONS_STATUSES = [
  "active",
  "inactive",
] as const;
export type AccommodationsStatus = (typeof ACCOMMODATIONS_STATUSES)[number];

export const ACCOMMODATIONS_STATUS_TRANSITIONS: Record<
  AccommodationsStatus,
  readonly string[]
> = {
  "active": ["inactive"],
  "inactive": ["active"],
};

// FamilyTravel
export const FAMILY_TRAVEL_STATUSES = [
  "requested",
  "confirmed",
  "cancelled",
] as const;
export type FamilyTravelStatus = (typeof FAMILY_TRAVEL_STATUSES)[number];

export const FAMILY_TRAVEL_STATUS_TRANSITIONS: Record<
  FamilyTravelStatus,
  readonly string[]
> = {
  "requested": ["confirmed", "cancelled"],
  "confirmed": ["requested", "cancelled"],
  "cancelled": [],
};

// HousingSupport
export const HOUSING_SUPPORT_STATUSES = [
  "open",
  "done",
] as const;
export type HousingSupportStatus = (typeof HOUSING_SUPPORT_STATUSES)[number];

export const HOUSING_SUPPORT_STATUS_TRANSITIONS: Record<
  HousingSupportStatus,
  readonly string[]
> = {
  "open": ["done"],
  "done": [],
};

// RelocationCases
export const RELOCATION_CASES_STATUSES = [
  "planned",
  "in_progress",
  "completed",
] as const;
export type RelocationCasesStatus = (typeof RELOCATION_CASES_STATUSES)[number];

export const RELOCATION_CASES_STATUS_TRANSITIONS: Record<
  RelocationCasesStatus,
  readonly string[]
> = {
  "planned": ["in_progress", "completed"],
  "in_progress": ["planned", "completed"],
  "completed": [],
};

// RelocationTasks
export const RELOCATION_TASKS_STATUSES = [
  "open",
  "done",
] as const;
export type RelocationTasksStatus = (typeof RELOCATION_TASKS_STATUSES)[number];

export const RELOCATION_TASKS_STATUS_TRANSITIONS: Record<
  RelocationTasksStatus,
  readonly string[]
> = {
  "open": ["done"],
  "done": [],
};

// Reservations
export const RESERVATIONS_STATUSES = [
  "requested",
  "confirmed",
  "cancelled",
] as const;
export type ReservationsStatus = (typeof RESERVATIONS_STATUSES)[number];

export const RESERVATIONS_STATUS_TRANSITIONS: Record<
  ReservationsStatus,
  readonly string[]
> = {
  "requested": ["confirmed", "cancelled"],
  "confirmed": ["requested", "cancelled"],
  "cancelled": [],
};

// VisaApplications
export const VISA_APPLICATIONS_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "rejected",
] as const;
export type VisaApplicationsStatus = (typeof VISA_APPLICATIONS_STATUSES)[number];

export const VISA_APPLICATIONS_STATUS_TRANSITIONS: Record<
  VisaApplicationsStatus,
  readonly string[]
> = {
  "draft": ["submitted", "approved", "rejected"],
  "submitted": ["draft", "approved", "rejected"],
  "approved": ["draft", "submitted", "rejected"],
  "rejected": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
