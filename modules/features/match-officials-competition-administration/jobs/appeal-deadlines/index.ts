import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const appealDeadlinesJobs = [  defineCompJob({
    id: "appeal-deadlines.stale-record-review",
    category: "appealDeadlines",
    task: "appeal-deadlines.stale-record-review",
    description:
      "Open appeal-deadlines records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
