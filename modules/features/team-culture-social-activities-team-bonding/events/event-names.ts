export const CULTURE_EVENT_NAMES = {
  birthdays: {
    created: "culture.birthdays.created",
    updated: "culture.birthdays.updated",
  },
  celebrations: {
    created: "culture.celebrations.created",
    updated: "culture.celebrations.updated",
    planned: "culture.celebrations.planned",
    done: "culture.celebrations.done",
  },
  dietaryRequirements: {
    created: "culture.dietary_requirements.created",
    updated: "culture.dietary_requirements.updated",
  },
  dinnerPlans: {
    created: "culture.dinner_plans.created",
    updated: "culture.dinner_plans.updated",
    draft: "culture.dinner_plans.draft",
    booked: "culture.dinner_plans.booked",
    done: "culture.dinner_plans.done",
  },
  events: {
    created: "culture.events.created",
    updated: "culture.events.updated",
    planned: "culture.events.planned",
    confirmed: "culture.events.confirmed",
    completed: "culture.events.completed",
    cancelled: "culture.events.cancelled",
  },
  expenses: {
    created: "culture.expenses.created",
    updated: "culture.expenses.updated",
  },
  feedback: {
    created: "culture.feedback.created",
    updated: "culture.feedback.updated",
  },
  recognitions: {
    created: "culture.recognitions.created",
    updated: "culture.recognitions.updated",
  },
  rsvps: {
    created: "culture.rsvps.created",
    updated: "culture.rsvps.updated",
    invited: "culture.rsvps.invited",
    accepted: "culture.rsvps.accepted",
    declined: "culture.rsvps.declined",
    cancelled: "culture.rsvps.cancelled",
  },
  socialBudgets: {
    created: "culture.social_budgets.created",
    updated: "culture.social_budgets.updated",
  },
  traditions: {
    created: "culture.traditions.created",
    updated: "culture.traditions.updated",
  },
  transport: {
    created: "culture.transport.created",
    updated: "culture.transport.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type CultureEventName =
  DeepValueOf<typeof CULTURE_EVENT_NAMES>;
