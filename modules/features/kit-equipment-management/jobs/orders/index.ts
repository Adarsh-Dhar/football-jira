import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const ordersJobs = [  defineKitJob({
    id: "orders.stale-record-review",
    category: "orders",
    task: "orders.stale-record-review",
    description:
      "Open orders records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
