export const SEASON_EVENT_NAMES = {
  budgetPlans: {
    created: "season.budget_plans.created",
    updated: "season.budget_plans.updated",
    draft: "season.budget_plans.draft",
    approved: "season.budget_plans.approved",
  },
  calendarEntries: {
    created: "season.calendar_entries.created",
    updated: "season.calendar_entries.updated",
    planned: "season.calendar_entries.planned",
    confirmed: "season.calendar_entries.confirmed",
    cancelled: "season.calendar_entries.cancelled",
  },
  initiatives: {
    created: "season.initiatives.created",
    updated: "season.initiatives.updated",
    proposed: "season.initiatives.proposed",
    active: "season.initiatives.active",
    completed: "season.initiatives.completed",
  },
  objectives: {
    created: "season.objectives.created",
    updated: "season.objectives.updated",
    draft: "season.objectives.draft",
    approved: "season.objectives.approved",
    achieved: "season.objectives.achieved",
    missed: "season.objectives.missed",
  },
  reviews: {
    created: "season.reviews.created",
    updated: "season.reviews.updated",
    scheduled: "season.reviews.scheduled",
    completed: "season.reviews.completed",
  },
  seasons: {
    created: "season.seasons.created",
    updated: "season.seasons.updated",
    planning: "season.seasons.planning",
    active: "season.seasons.active",
    closed: "season.seasons.closed",
  },
  squadPlans: {
    created: "season.squad_plans.created",
    updated: "season.squad_plans.updated",
    draft: "season.squad_plans.draft",
    approved: "season.squad_plans.approved",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type SeasonEventName =
  DeepValueOf<typeof SEASON_EVENT_NAMES>;
