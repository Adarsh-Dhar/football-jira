export const CEVENT_EVENT_NAMES = {
  appearances: {
    created: "cevent.appearances.created",
    updated: "cevent.appearances.updated",
    requested: "cevent.appearances.requested",
    confirmed: "cevent.appearances.confirmed",
    declined: "cevent.appearances.declined",
    completed: "cevent.appearances.completed",
  },
  eventReports: {
    created: "cevent.event_reports.created",
    updated: "cevent.event_reports.updated",
    draft: "cevent.event_reports.draft",
    final: "cevent.event_reports.final",
  },
  events: {
    created: "cevent.events.created",
    updated: "cevent.events.updated",
    planned: "cevent.events.planned",
    confirmed: "cevent.events.confirmed",
    completed: "cevent.events.completed",
    cancelled: "cevent.events.cancelled",
  },
  expenditure: {
    created: "cevent.expenditure.created",
    updated: "cevent.expenditure.updated",
  },
  guests: {
    created: "cevent.guests.created",
    updated: "cevent.guests.updated",
    invited: "cevent.guests.invited",
    confirmed: "cevent.guests.confirmed",
    declined: "cevent.guests.declined",
    attended: "cevent.guests.attended",
  },
  hospitalityPackages: {
    created: "cevent.hospitality_packages.created",
    updated: "cevent.hospitality_packages.updated",
    draft: "cevent.hospitality_packages.draft",
    on_sale: "cevent.hospitality_packages.on_sale",
    closed: "cevent.hospitality_packages.closed",
  },
  partners: {
    created: "cevent.partners.created",
    updated: "cevent.partners.updated",
    active: "cevent.partners.active",
    inactive: "cevent.partners.inactive",
  },
  registrations: {
    created: "cevent.registrations.created",
    updated: "cevent.registrations.updated",
    registered: "cevent.registrations.registered",
    attended: "cevent.registrations.attended",
    cancelled: "cevent.registrations.cancelled",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type CeventEventName =
  DeepValueOf<typeof CEVENT_EVENT_NAMES>;
