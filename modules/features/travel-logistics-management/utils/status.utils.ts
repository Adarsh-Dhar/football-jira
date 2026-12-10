/**
 * travel-logistics-management domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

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

// Disruptions
export const DISRUPTIONS_STATUSES = [
  "open",
  "mitigating",
  "resolved",
] as const;
export type DisruptionsStatus = (typeof DISRUPTIONS_STATUSES)[number];

export const DISRUPTIONS_STATUS_TRANSITIONS: Record<
  DisruptionsStatus,
  readonly string[]
> = {
  "open": ["mitigating", "resolved"],
  "mitigating": ["open", "resolved"],
  "resolved": [],
};

// EquipmentShipments
export const EQUIPMENT_SHIPMENTS_STATUSES = [
  "packed",
  "in_transit",
  "delivered",
] as const;
export type EquipmentShipmentsStatus = (typeof EQUIPMENT_SHIPMENTS_STATUSES)[number];

export const EQUIPMENT_SHIPMENTS_STATUS_TRANSITIONS: Record<
  EquipmentShipmentsStatus,
  readonly string[]
> = {
  "packed": ["in_transit", "delivered"],
  "in_transit": ["packed", "delivered"],
  "delivered": ["packed", "in_transit"],
};

// Itineraries
export const ITINERARIES_STATUSES = [
  "draft",
  "published",
] as const;
export type ItinerariesStatus = (typeof ITINERARIES_STATUSES)[number];

export const ITINERARIES_STATUS_TRANSITIONS: Record<
  ItinerariesStatus,
  readonly string[]
> = {
  "draft": ["published"],
  "published": ["draft"],
};

// Transfers
export const TRANSFERS_STATUSES = [
  "requested",
  "confirmed",
  "done",
] as const;
export type TransfersStatus = (typeof TRANSFERS_STATUSES)[number];

export const TRANSFERS_STATUS_TRANSITIONS: Record<
  TransfersStatus,
  readonly string[]
> = {
  "requested": ["confirmed", "done"],
  "confirmed": ["requested", "done"],
  "done": [],
};

// TravelDocuments
export const TRAVEL_DOCUMENTS_STATUSES = [
  "pending",
  "verified",
  "missing",
] as const;
export type TravelDocumentsStatus = (typeof TRAVEL_DOCUMENTS_STATUSES)[number];

export const TRAVEL_DOCUMENTS_STATUS_TRANSITIONS: Record<
  TravelDocumentsStatus,
  readonly string[]
> = {
  "pending": ["verified", "missing"],
  "verified": ["pending", "missing"],
  "missing": ["pending", "verified"],
};

// TravelSafetyPlans
export const TRAVEL_SAFETY_PLANS_STATUSES = [
  "draft",
  "approved",
] as const;
export type TravelSafetyPlansStatus = (typeof TRAVEL_SAFETY_PLANS_STATUSES)[number];

export const TRAVEL_SAFETY_PLANS_STATUS_TRANSITIONS: Record<
  TravelSafetyPlansStatus,
  readonly string[]
> = {
  "draft": ["approved"],
  "approved": ["draft"],
};

// TravellerManifest
export const TRAVELLER_MANIFEST_STATUSES = [
  "confirmed",
  "cancelled",
] as const;
export type TravellerManifestStatus = (typeof TRAVELLER_MANIFEST_STATUSES)[number];

export const TRAVELLER_MANIFEST_STATUS_TRANSITIONS: Record<
  TravellerManifestStatus,
  readonly string[]
> = {
  "confirmed": ["cancelled"],
  "cancelled": [],
};

// Trips
export const TRIPS_STATUSES = [
  "planning",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type TripsStatus = (typeof TRIPS_STATUSES)[number];

export const TRIPS_STATUS_TRANSITIONS: Record<
  TripsStatus,
  readonly string[]
> = {
  "planning": ["confirmed", "in_progress", "completed", "cancelled"],
  "confirmed": ["planning", "in_progress", "completed", "cancelled"],
  "in_progress": ["planning", "confirmed", "completed", "cancelled"],
  "completed": [],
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
