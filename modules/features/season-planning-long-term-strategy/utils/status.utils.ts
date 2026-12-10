/**
 * season-planning-long-term-strategy domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// BudgetPlans
export const BUDGET_PLANS_STATUSES = [
  "draft",
  "approved",
] as const;
export type BudgetPlansStatus = (typeof BUDGET_PLANS_STATUSES)[number];

export const BUDGET_PLANS_STATUS_TRANSITIONS: Record<
  BudgetPlansStatus,
  readonly string[]
> = {
  "draft": ["approved"],
  "approved": ["draft"],
};

// CalendarEntries
export const CALENDAR_ENTRIES_STATUSES = [
  "planned",
  "confirmed",
  "cancelled",
] as const;
export type CalendarEntriesStatus = (typeof CALENDAR_ENTRIES_STATUSES)[number];

export const CALENDAR_ENTRIES_STATUS_TRANSITIONS: Record<
  CalendarEntriesStatus,
  readonly string[]
> = {
  "planned": ["confirmed", "cancelled"],
  "confirmed": ["planned", "cancelled"],
  "cancelled": [],
};

// Initiatives
export const INITIATIVES_STATUSES = [
  "proposed",
  "active",
  "completed",
] as const;
export type InitiativesStatus = (typeof INITIATIVES_STATUSES)[number];

export const INITIATIVES_STATUS_TRANSITIONS: Record<
  InitiativesStatus,
  readonly string[]
> = {
  "proposed": ["active", "completed"],
  "active": ["proposed", "completed"],
  "completed": [],
};

// Objectives
export const OBJECTIVES_STATUSES = [
  "draft",
  "approved",
  "achieved",
  "missed",
] as const;
export type ObjectivesStatus = (typeof OBJECTIVES_STATUSES)[number];

export const OBJECTIVES_STATUS_TRANSITIONS: Record<
  ObjectivesStatus,
  readonly string[]
> = {
  "draft": ["approved", "achieved", "missed"],
  "approved": ["draft", "achieved", "missed"],
  "achieved": ["draft", "approved", "missed"],
  "missed": ["draft", "approved", "achieved"],
};

// Reviews
export const REVIEWS_STATUSES = [
  "scheduled",
  "completed",
] as const;
export type ReviewsStatus = (typeof REVIEWS_STATUSES)[number];

export const REVIEWS_STATUS_TRANSITIONS: Record<
  ReviewsStatus,
  readonly string[]
> = {
  "scheduled": ["completed"],
  "completed": [],
};

// Seasons
export const SEASONS_STATUSES = [
  "planning",
  "active",
  "closed",
] as const;
export type SeasonsStatus = (typeof SEASONS_STATUSES)[number];

export const SEASONS_STATUS_TRANSITIONS: Record<
  SeasonsStatus,
  readonly string[]
> = {
  "planning": ["active", "closed"],
  "active": ["planning", "closed"],
  "closed": [],
};

// SquadPlans
export const SQUAD_PLANS_STATUSES = [
  "draft",
  "approved",
] as const;
export type SquadPlansStatus = (typeof SQUAD_PLANS_STATUSES)[number];

export const SQUAD_PLANS_STATUS_TRANSITIONS: Record<
  SquadPlansStatus,
  readonly string[]
> = {
  "draft": ["approved"],
  "approved": ["draft"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
