import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const itemsJobs = [  defineKitJob({
    id: "items.stale-record-review",
    category: "items",
    task: "items.stale-record-review",
    description:
      "Open items records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
