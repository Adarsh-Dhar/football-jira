import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const repairsJobs = [  defineKitJob({
    id: "repairs.stale-record-review",
    category: "repairs",
    task: "repairs.stale-record-review",
    description:
      "Open repairs records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
