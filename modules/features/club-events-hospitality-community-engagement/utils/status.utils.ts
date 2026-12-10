/**
 * club-events-hospitality-community-engagement domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Appearances
export const APPEARANCES_STATUSES = [
  "requested",
  "confirmed",
  "declined",
  "completed",
] as const;
export type AppearancesStatus = (typeof APPEARANCES_STATUSES)[number];

export const APPEARANCES_STATUS_TRANSITIONS: Record<
  AppearancesStatus,
  readonly string[]
> = {
  "requested": ["confirmed", "declined", "completed"],
  "confirmed": ["requested", "declined", "completed"],
  "declined": ["requested", "confirmed", "completed"],
  "completed": [],
};

// EventReports
export const EVENT_REPORTS_STATUSES = [
  "draft",
  "final",
] as const;
export type EventReportsStatus = (typeof EVENT_REPORTS_STATUSES)[number];

export const EVENT_REPORTS_STATUS_TRANSITIONS: Record<
  EventReportsStatus,
  readonly string[]
> = {
  "draft": ["final"],
  "final": ["draft"],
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

// Guests
export const GUESTS_STATUSES = [
  "invited",
  "confirmed",
  "declined",
  "attended",
] as const;
export type GuestsStatus = (typeof GUESTS_STATUSES)[number];

export const GUESTS_STATUS_TRANSITIONS: Record<
  GuestsStatus,
  readonly string[]
> = {
  "invited": ["confirmed", "declined", "attended"],
  "confirmed": ["invited", "declined", "attended"],
  "declined": ["invited", "confirmed", "attended"],
  "attended": ["invited", "confirmed", "declined"],
};

// HospitalityPackages
export const HOSPITALITY_PACKAGES_STATUSES = [
  "draft",
  "on_sale",
  "closed",
] as const;
export type HospitalityPackagesStatus = (typeof HOSPITALITY_PACKAGES_STATUSES)[number];

export const HOSPITALITY_PACKAGES_STATUS_TRANSITIONS: Record<
  HospitalityPackagesStatus,
  readonly string[]
> = {
  "draft": ["on_sale", "closed"],
  "on_sale": ["draft", "closed"],
  "closed": [],
};

// Partners
export const PARTNERS_STATUSES = [
  "active",
  "inactive",
] as const;
export type PartnersStatus = (typeof PARTNERS_STATUSES)[number];

export const PARTNERS_STATUS_TRANSITIONS: Record<
  PartnersStatus,
  readonly string[]
> = {
  "active": ["inactive"],
  "inactive": ["active"],
};

// Registrations
export const REGISTRATIONS_STATUSES = [
  "registered",
  "attended",
  "cancelled",
] as const;
export type RegistrationsStatus = (typeof REGISTRATIONS_STATUSES)[number];

export const REGISTRATIONS_STATUS_TRANSITIONS: Record<
  RegistrationsStatus,
  readonly string[]
> = {
  "registered": ["attended", "cancelled"],
  "attended": ["registered", "cancelled"],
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
