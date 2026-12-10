import {
  DAY,
  WEEK,
  defineDiscJob,
} from "../job.types.ts";
export const appealsJobs = [  defineDiscJob({
    id: "appeals.stale-record-review",
    category: "appeals",
    task: "appeals.stale-record-review",
    description:
      "Open appeals records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
