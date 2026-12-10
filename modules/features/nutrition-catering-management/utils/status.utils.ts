/**
 * nutrition-catering-management domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// CateringOrders
export const CATERING_ORDERS_STATUSES = [
  "requested",
  "confirmed",
  "delivered",
] as const;
export type CateringOrdersStatus = (typeof CATERING_ORDERS_STATUSES)[number];

export const CATERING_ORDERS_STATUS_TRANSITIONS: Record<
  CateringOrdersStatus,
  readonly string[]
> = {
  "requested": ["confirmed", "delivered"],
  "confirmed": ["requested", "delivered"],
  "delivered": ["requested", "confirmed"],
};

// MatchdayCatering
export const MATCHDAY_CATERING_STATUSES = [
  "planned",
  "confirmed",
  "served",
] as const;
export type MatchdayCateringStatus = (typeof MATCHDAY_CATERING_STATUSES)[number];

export const MATCHDAY_CATERING_STATUS_TRANSITIONS: Record<
  MatchdayCateringStatus,
  readonly string[]
> = {
  "planned": ["confirmed", "served"],
  "confirmed": ["planned", "served"],
  "served": ["planned", "confirmed"],
};

// MealPlans
export const MEAL_PLANS_STATUSES = [
  "draft",
  "confirmed",
  "served",
] as const;
export type MealPlansStatus = (typeof MEAL_PLANS_STATUSES)[number];

export const MEAL_PLANS_STATUS_TRANSITIONS: Record<
  MealPlansStatus,
  readonly string[]
> = {
  "draft": ["confirmed", "served"],
  "confirmed": ["draft", "served"],
  "served": ["draft", "confirmed"],
};

// Menus
export const MENUS_STATUSES = [
  "draft",
  "approved",
  "retired",
] as const;
export type MenusStatus = (typeof MENUS_STATUSES)[number];

export const MENUS_STATUS_TRANSITIONS: Record<
  MenusStatus,
  readonly string[]
> = {
  "draft": ["approved", "retired"],
  "approved": ["draft", "retired"],
  "retired": ["draft", "approved"],
};

// SupplementApprovals
export const SUPPLEMENT_APPROVALS_STATUSES = [
  "requested",
  "approved",
  "rejected",
] as const;
export type SupplementApprovalsStatus = (typeof SUPPLEMENT_APPROVALS_STATUSES)[number];

export const SUPPLEMENT_APPROVALS_STATUS_TRANSITIONS: Record<
  SupplementApprovalsStatus,
  readonly string[]
> = {
  "requested": ["approved", "rejected"],
  "approved": ["requested", "rejected"],
  "rejected": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
