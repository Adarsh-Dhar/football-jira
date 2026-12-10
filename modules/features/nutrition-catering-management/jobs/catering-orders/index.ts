import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const cateringOrdersJobs = [  defineNutrJob({
    id: "catering-orders.stale-record-review",
    category: "cateringOrders",
    task: "catering-orders.stale-record-review",
    description:
      "Open catering-orders records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
