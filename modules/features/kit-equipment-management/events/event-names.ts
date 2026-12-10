export const KIT_EVENT_NAMES = {
  issues: {
    created: "kit.issues.created",
    updated: "kit.issues.updated",
    issued: "kit.issues.issued",
    returned: "kit.issues.returned",
    lost: "kit.issues.lost",
  },
  items: {
    created: "kit.items.created",
    updated: "kit.items.updated",
    in_stock: "kit.items.in_stock",
    issued: "kit.items.issued",
    repair: "kit.items.repair",
    retired: "kit.items.retired",
  },
  laundryBatches: {
    created: "kit.laundry_batches.created",
    updated: "kit.laundry_batches.updated",
    received: "kit.laundry_batches.received",
    washing: "kit.laundry_batches.washing",
    ready: "kit.laundry_batches.ready",
  },
  matchdayKitPlans: {
    created: "kit.matchday_kit_plans.created",
    updated: "kit.matchday_kit_plans.updated",
    draft: "kit.matchday_kit_plans.draft",
    confirmed: "kit.matchday_kit_plans.confirmed",
    packed: "kit.matchday_kit_plans.packed",
  },
  orders: {
    created: "kit.orders.created",
    updated: "kit.orders.updated",
    requested: "kit.orders.requested",
    ordered: "kit.orders.ordered",
    delivered: "kit.orders.delivered",
  },
  readinessChecklists: {
    created: "kit.readiness_checklists.created",
    updated: "kit.readiness_checklists.updated",
    open: "kit.readiness_checklists.open",
    complete: "kit.readiness_checklists.complete",
  },
  repairs: {
    created: "kit.repairs.created",
    updated: "kit.repairs.updated",
    open: "kit.repairs.open",
    in_progress: "kit.repairs.in_progress",
    done: "kit.repairs.done",
  },
  stockLevels: {
    created: "kit.stock_levels.created",
    updated: "kit.stock_levels.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type KitEventName =
  DeepValueOf<typeof KIT_EVENT_NAMES>;
