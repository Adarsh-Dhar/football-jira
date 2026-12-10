export const MEDP_EVENT_NAMES = {
  appointments: {
    created: "medp.appointment.created",
    updated: "medp.appointment.updated",
    rescheduled: "medp.appointment.rescheduled",
    completed: "medp.appointment.completed",
    cancelled: "medp.appointment.cancelled",
    noShow: "medp.appointment.no_show",
  },
  staffRosters: {
    created: "medp.staff_roster.created",
    updated: "medp.staff_roster.updated",
  },
  availabilityFeed: {
    received: "medp.availability.received",
    updated: "medp.availability.updated",
    applied: "medp.availability.applied",
    rejected: "medp.availability.rejected",
  },
  clearanceRequests: {
    requested: "medp.clearance.requested",
    updated: "medp.clearance.updated",
    scheduled: "medp.clearance.scheduled",
    approved: "medp.clearance.approved",
    rejected: "medp.clearance.rejected",
    completed: "medp.clearance.completed",
    cancelled: "medp.clearance.cancelled",
  },
  screeningSchedules: {
    planned: "medp.screening.planned",
    updated: "medp.screening.updated",
    completed: "medp.screening.completed",
    cancelled: "medp.screening.cancelled",
  },
  matchdayCover: {
    requested: "medp.matchday_cover.requested",
    updated: "medp.matchday_cover.updated",
    confirmed: "medp.matchday_cover.confirmed",
  },
  treatmentRooms: {
    booked: "medp.treatment_room.booked",
    updated: "medp.treatment_room.updated",
    released: "medp.treatment_room.released",
  },
  supplies: {
    created: "medp.supply.created",
    updated: "medp.supply.updated",
  },
  systemLinks: {
    created: "medp.system_link.created",
    updated: "medp.system_link.updated",
    revoked: "medp.system_link.revoked",
  },
  coordinationTasks: {
    created: "medp.coordination_task.created",
    updated: "medp.coordination_task.updated",
    statusChanged: "medp.coordination_task.status_changed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type MedpEventName =
  DeepValueOf<typeof MEDP_EVENT_NAMES>;
