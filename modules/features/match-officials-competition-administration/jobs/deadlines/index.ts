import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const deadlinesJobs = [  defineCompJob({
    id: "deadlines.stale-record-review",
    category: "deadlines",
    task: "deadlines.stale-record-review",
    description:
      "Open deadlines records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
