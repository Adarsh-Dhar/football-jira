export const FAC_EVENT_NAMES = {
  assets: {
    created: "fac.assets.created",
    updated: "fac.assets.updated",
    in_service: "fac.assets.in_service",
    repair: "fac.assets.repair",
    retired: "fac.assets.retired",
  },
  bookings: {
    created: "fac.bookings.created",
    updated: "fac.bookings.updated",
    requested: "fac.bookings.requested",
    confirmed: "fac.bookings.confirmed",
    cancelled: "fac.bookings.cancelled",
  },
  cleaningSchedules: {
    created: "fac.cleaning_schedules.created",
    updated: "fac.cleaning_schedules.updated",
    scheduled: "fac.cleaning_schedules.scheduled",
    done: "fac.cleaning_schedules.done",
  },
  contractors: {
    created: "fac.contractors.created",
    updated: "fac.contractors.updated",
    active: "fac.contractors.active",
    inactive: "fac.contractors.inactive",
  },
  facilities: {
    created: "fac.facilities.created",
    updated: "fac.facilities.updated",
    operational: "fac.facilities.operational",
    limited: "fac.facilities.limited",
    closed: "fac.facilities.closed",
  },
  incidents: {
    created: "fac.incidents.created",
    updated: "fac.incidents.updated",
    reported: "fac.incidents.reported",
    investigating: "fac.incidents.investigating",
    closed: "fac.incidents.closed",
  },
  inspections: {
    created: "fac.inspections.created",
    updated: "fac.inspections.updated",
    scheduled: "fac.inspections.scheduled",
    passed: "fac.inspections.passed",
    failed: "fac.inspections.failed",
  },
  maintenanceSchedules: {
    created: "fac.maintenance_schedules.created",
    updated: "fac.maintenance_schedules.updated",
    scheduled: "fac.maintenance_schedules.scheduled",
    done: "fac.maintenance_schedules.done",
    overdue: "fac.maintenance_schedules.overdue",
  },
  repairRequests: {
    created: "fac.repair_requests.created",
    updated: "fac.repair_requests.updated",
    open: "fac.repair_requests.open",
    assigned: "fac.repair_requests.assigned",
    in_progress: "fac.repair_requests.in_progress",
    resolved: "fac.repair_requests.resolved",
  },
  vehicles: {
    created: "fac.vehicles.created",
    updated: "fac.vehicles.updated",
    available: "fac.vehicles.available",
    in_use: "fac.vehicles.in_use",
    maintenance: "fac.vehicles.maintenance",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type FacEventName =
  DeepValueOf<typeof FAC_EVENT_NAMES>;
