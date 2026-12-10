export const ACCOM_EVENT_NAMES = {
  accommodations: {
    created: "accom.accommodations.created",
    updated: "accom.accommodations.updated",
    active: "accom.accommodations.active",
    inactive: "accom.accommodations.inactive",
  },
  familyTravel: {
    created: "accom.family_travel.created",
    updated: "accom.family_travel.updated",
    requested: "accom.family_travel.requested",
    confirmed: "accom.family_travel.confirmed",
    cancelled: "accom.family_travel.cancelled",
  },
  housingSupport: {
    created: "accom.housing_support.created",
    updated: "accom.housing_support.updated",
    open: "accom.housing_support.open",
    done: "accom.housing_support.done",
  },
  relocationCases: {
    created: "accom.relocation_cases.created",
    updated: "accom.relocation_cases.updated",
    planned: "accom.relocation_cases.planned",
    in_progress: "accom.relocation_cases.in_progress",
    completed: "accom.relocation_cases.completed",
  },
  relocationTasks: {
    created: "accom.relocation_tasks.created",
    updated: "accom.relocation_tasks.updated",
    open: "accom.relocation_tasks.open",
    done: "accom.relocation_tasks.done",
  },
  reservations: {
    created: "accom.reservations.created",
    updated: "accom.reservations.updated",
    requested: "accom.reservations.requested",
    confirmed: "accom.reservations.confirmed",
    cancelled: "accom.reservations.cancelled",
  },
  roomAllocations: {
    created: "accom.room_allocations.created",
    updated: "accom.room_allocations.updated",
  },
  visaApplications: {
    created: "accom.visa_applications.created",
    updated: "accom.visa_applications.updated",
    draft: "accom.visa_applications.draft",
    submitted: "accom.visa_applications.submitted",
    approved: "accom.visa_applications.approved",
    rejected: "accom.visa_applications.rejected",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type AccomEventName =
  DeepValueOf<typeof ACCOM_EVENT_NAMES>;
