export const LOGI_EVENT_NAMES = {
  bookings: {
    created: "logi.bookings.created",
    updated: "logi.bookings.updated",
    requested: "logi.bookings.requested",
    confirmed: "logi.bookings.confirmed",
    cancelled: "logi.bookings.cancelled",
  },
  disruptions: {
    created: "logi.disruptions.created",
    updated: "logi.disruptions.updated",
    open: "logi.disruptions.open",
    mitigating: "logi.disruptions.mitigating",
    resolved: "logi.disruptions.resolved",
  },
  equipmentShipments: {
    created: "logi.equipment_shipments.created",
    updated: "logi.equipment_shipments.updated",
    packed: "logi.equipment_shipments.packed",
    in_transit: "logi.equipment_shipments.in_transit",
    delivered: "logi.equipment_shipments.delivered",
  },
  itineraries: {
    created: "logi.itineraries.created",
    updated: "logi.itineraries.updated",
    draft: "logi.itineraries.draft",
    published: "logi.itineraries.published",
  },
  transfers: {
    created: "logi.transfers.created",
    updated: "logi.transfers.updated",
    requested: "logi.transfers.requested",
    confirmed: "logi.transfers.confirmed",
    done: "logi.transfers.done",
  },
  travelDocuments: {
    created: "logi.travel_documents.created",
    updated: "logi.travel_documents.updated",
    pending: "logi.travel_documents.pending",
    verified: "logi.travel_documents.verified",
    missing: "logi.travel_documents.missing",
  },
  travelSafetyPlans: {
    created: "logi.travel_safety_plans.created",
    updated: "logi.travel_safety_plans.updated",
    draft: "logi.travel_safety_plans.draft",
    approved: "logi.travel_safety_plans.approved",
  },
  travellerManifest: {
    created: "logi.traveller_manifest.created",
    updated: "logi.traveller_manifest.updated",
    confirmed: "logi.traveller_manifest.confirmed",
    cancelled: "logi.traveller_manifest.cancelled",
  },
  trips: {
    created: "logi.trips.created",
    updated: "logi.trips.updated",
    planning: "logi.trips.planning",
    confirmed: "logi.trips.confirmed",
    in_progress: "logi.trips.in_progress",
    completed: "logi.trips.completed",
    cancelled: "logi.trips.cancelled",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type LogiEventName =
  DeepValueOf<typeof LOGI_EVENT_NAMES>;
