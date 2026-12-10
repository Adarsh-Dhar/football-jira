/**
 * facilities-infrastructure-maintenance domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Assets
export const ASSETS_STATUSES = [
  "in_service",
  "repair",
  "retired",
] as const;
export type AssetsStatus = (typeof ASSETS_STATUSES)[number];

export const ASSETS_STATUS_TRANSITIONS: Record<
  AssetsStatus,
  readonly string[]
> = {
  "in_service": ["repair", "retired"],
  "repair": ["in_service", "retired"],
  "retired": ["in_service", "repair"],
};

// Bookings
export const BOOKINGS_STATUSES = [
  "requested",
  "confirmed",
  "cancelled",
] as const;
export type BookingsStatus = (typeof BOOKINGS_STATUSES)[number];

export const BOOKINGS_STATUS_TRANSITIONS: Record<
  BookingsStatus,
  readonly string[]
> = {
  "requested": ["confirmed", "cancelled"],
  "confirmed": ["requested", "cancelled"],
  "cancelled": [],
};

// CleaningSchedules
export const CLEANING_SCHEDULES_STATUSES = [
  "scheduled",
  "done",
] as const;
export type CleaningSchedulesStatus = (typeof CLEANING_SCHEDULES_STATUSES)[number];

export const CLEANING_SCHEDULES_STATUS_TRANSITIONS: Record<
  CleaningSchedulesStatus,
  readonly string[]
> = {
  "scheduled": ["done"],
  "done": [],
};

// Contractors
export const CONTRACTORS_STATUSES = [
  "active",
  "inactive",
] as const;
export type ContractorsStatus = (typeof CONTRACTORS_STATUSES)[number];

export const CONTRACTORS_STATUS_TRANSITIONS: Record<
  ContractorsStatus,
  readonly string[]
> = {
  "active": ["inactive"],
  "inactive": ["active"],
};

// Facilities
export const FACILITIES_STATUSES = [
  "operational",
  "limited",
  "closed",
] as const;
export type FacilitiesStatus = (typeof FACILITIES_STATUSES)[number];

export const FACILITIES_STATUS_TRANSITIONS: Record<
  FacilitiesStatus,
  readonly string[]
> = {
  "operational": ["limited", "closed"],
  "limited": ["operational", "closed"],
  "closed": [],
};

// Incidents
export const INCIDENTS_STATUSES = [
  "reported",
  "investigating",
  "closed",
] as const;
export type IncidentsStatus = (typeof INCIDENTS_STATUSES)[number];

export const INCIDENTS_STATUS_TRANSITIONS: Record<
  IncidentsStatus,
  readonly string[]
> = {
  "reported": ["investigating", "closed"],
  "investigating": ["reported", "closed"],
  "closed": [],
};

// Inspections
export const INSPECTIONS_STATUSES = [
  "scheduled",
  "passed",
  "failed",
] as const;
export type InspectionsStatus = (typeof INSPECTIONS_STATUSES)[number];

export const INSPECTIONS_STATUS_TRANSITIONS: Record<
  InspectionsStatus,
  readonly string[]
> = {
  "scheduled": ["passed", "failed"],
  "passed": ["scheduled", "failed"],
  "failed": [],
};

// MaintenanceSchedules
export const MAINTENANCE_SCHEDULES_STATUSES = [
  "scheduled",
  "done",
  "overdue",
] as const;
export type MaintenanceSchedulesStatus = (typeof MAINTENANCE_SCHEDULES_STATUSES)[number];

export const MAINTENANCE_SCHEDULES_STATUS_TRANSITIONS: Record<
  MaintenanceSchedulesStatus,
  readonly string[]
> = {
  "scheduled": ["done", "overdue"],
  "done": [],
  "overdue": ["scheduled", "done"],
};

// RepairRequests
export const REPAIR_REQUESTS_STATUSES = [
  "open",
  "assigned",
  "in_progress",
  "resolved",
] as const;
export type RepairRequestsStatus = (typeof REPAIR_REQUESTS_STATUSES)[number];

export const REPAIR_REQUESTS_STATUS_TRANSITIONS: Record<
  RepairRequestsStatus,
  readonly string[]
> = {
  "open": ["assigned", "in_progress", "resolved"],
  "assigned": ["open", "in_progress", "resolved"],
  "in_progress": ["open", "assigned", "resolved"],
  "resolved": [],
};

// Vehicles
export const VEHICLES_STATUSES = [
  "available",
  "in_use",
  "maintenance",
] as const;
export type VehiclesStatus = (typeof VEHICLES_STATUSES)[number];

export const VEHICLES_STATUS_TRANSITIONS: Record<
  VehiclesStatus,
  readonly string[]
> = {
  "available": ["in_use", "maintenance"],
  "in_use": ["available", "maintenance"],
  "maintenance": ["available", "in_use"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
