import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const surveysJobs = [  defineRelJob({
    id: "surveys.stale-record-review",
    category: "surveys",
    task: "surveys.stale-record-review",
    description:
      "Open surveys records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
