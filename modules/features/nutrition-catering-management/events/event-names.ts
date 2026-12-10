export const NUTR_EVENT_NAMES = {
  cateringOrders: {
    created: "nutr.catering_orders.created",
    updated: "nutr.catering_orders.updated",
    requested: "nutr.catering_orders.requested",
    confirmed: "nutr.catering_orders.confirmed",
    delivered: "nutr.catering_orders.delivered",
  },
  dietaryRequirements: {
    created: "nutr.dietary_requirements.created",
    updated: "nutr.dietary_requirements.updated",
  },
  feedback: {
    created: "nutr.feedback.created",
    updated: "nutr.feedback.updated",
  },
  matchdayCatering: {
    created: "nutr.matchday_catering.created",
    updated: "nutr.matchday_catering.updated",
    planned: "nutr.matchday_catering.planned",
    confirmed: "nutr.matchday_catering.confirmed",
    served: "nutr.matchday_catering.served",
  },
  mealPlans: {
    created: "nutr.meal_plans.created",
    updated: "nutr.meal_plans.updated",
    draft: "nutr.meal_plans.draft",
    confirmed: "nutr.meal_plans.confirmed",
    served: "nutr.meal_plans.served",
  },
  menus: {
    created: "nutr.menus.created",
    updated: "nutr.menus.updated",
    draft: "nutr.menus.draft",
    approved: "nutr.menus.approved",
    retired: "nutr.menus.retired",
  },
  stockItems: {
    created: "nutr.stock_items.created",
    updated: "nutr.stock_items.updated",
  },
  supplementApprovals: {
    created: "nutr.supplement_approvals.created",
    updated: "nutr.supplement_approvals.updated",
    requested: "nutr.supplement_approvals.requested",
    approved: "nutr.supplement_approvals.approved",
    rejected: "nutr.supplement_approvals.rejected",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type NutrEventName =
  DeepValueOf<typeof NUTR_EVENT_NAMES>;
