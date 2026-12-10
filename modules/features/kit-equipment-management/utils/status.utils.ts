/**
 * kit-equipment-management domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Issues
export const ISSUES_STATUSES = [
  "issued",
  "returned",
  "lost",
] as const;
export type IssuesStatus = (typeof ISSUES_STATUSES)[number];

export const ISSUES_STATUS_TRANSITIONS: Record<
  IssuesStatus,
  readonly string[]
> = {
  "issued": ["returned", "lost"],
  "returned": ["issued", "lost"],
  "lost": ["issued", "returned"],
};

// Items
export const ITEMS_STATUSES = [
  "in_stock",
  "issued",
  "repair",
  "retired",
] as const;
export type ItemsStatus = (typeof ITEMS_STATUSES)[number];

export const ITEMS_STATUS_TRANSITIONS: Record<
  ItemsStatus,
  readonly string[]
> = {
  "in_stock": ["issued", "repair", "retired"],
  "issued": ["in_stock", "repair", "retired"],
  "repair": ["in_stock", "issued", "retired"],
  "retired": ["in_stock", "issued", "repair"],
};

// LaundryBatches
export const LAUNDRY_BATCHES_STATUSES = [
  "received",
  "washing",
  "ready",
] as const;
export type LaundryBatchesStatus = (typeof LAUNDRY_BATCHES_STATUSES)[number];

export const LAUNDRY_BATCHES_STATUS_TRANSITIONS: Record<
  LaundryBatchesStatus,
  readonly string[]
> = {
  "received": ["washing", "ready"],
  "washing": ["received", "ready"],
  "ready": ["received", "washing"],
};

// MatchdayKitPlans
export const MATCHDAY_KIT_PLANS_STATUSES = [
  "draft",
  "confirmed",
  "packed",
] as const;
export type MatchdayKitPlansStatus = (typeof MATCHDAY_KIT_PLANS_STATUSES)[number];

export const MATCHDAY_KIT_PLANS_STATUS_TRANSITIONS: Record<
  MatchdayKitPlansStatus,
  readonly string[]
> = {
  "draft": ["confirmed", "packed"],
  "confirmed": ["draft", "packed"],
  "packed": ["draft", "confirmed"],
};

// Orders
export const ORDERS_STATUSES = [
  "requested",
  "ordered",
  "delivered",
] as const;
export type OrdersStatus = (typeof ORDERS_STATUSES)[number];

export const ORDERS_STATUS_TRANSITIONS: Record<
  OrdersStatus,
  readonly string[]
> = {
  "requested": ["ordered", "delivered"],
  "ordered": ["requested", "delivered"],
  "delivered": ["requested", "ordered"],
};

// ReadinessChecklists
export const READINESS_CHECKLISTS_STATUSES = [
  "open",
  "complete",
] as const;
export type ReadinessChecklistsStatus = (typeof READINESS_CHECKLISTS_STATUSES)[number];

export const READINESS_CHECKLISTS_STATUS_TRANSITIONS: Record<
  ReadinessChecklistsStatus,
  readonly string[]
> = {
  "open": ["complete"],
  "complete": ["open"],
};

// Repairs
export const REPAIRS_STATUSES = [
  "open",
  "in_progress",
  "done",
] as const;
export type RepairsStatus = (typeof REPAIRS_STATUSES)[number];

export const REPAIRS_STATUS_TRANSITIONS: Record<
  RepairsStatus,
  readonly string[]
> = {
  "open": ["in_progress", "done"],
  "in_progress": ["open", "done"],
  "done": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
