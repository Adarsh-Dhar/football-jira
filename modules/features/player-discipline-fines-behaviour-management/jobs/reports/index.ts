import {
  DAY,
  WEEK,
  defineDiscJob,
} from "../job.types.ts";
export const reportsJobs = [  defineDiscJob({
    id: "reports.stale-record-review",
    category: "reports",
    task: "reports.stale-record-review",
    description:
      "Open reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
