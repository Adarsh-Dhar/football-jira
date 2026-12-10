import {
  DAY,
  WEEK,
  defineDiscJob,
} from "../job.types.ts";
export const sanctionsJobs = [  defineDiscJob({
    id: "sanctions.stale-record-review",
    category: "sanctions",
    task: "sanctions.stale-record-review",
    description:
      "Open sanctions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
