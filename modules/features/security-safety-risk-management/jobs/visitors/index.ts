import {
  DAY,
  WEEK,
  defineSecJob,
} from "../job.types.ts";
export const visitorsJobs = [  defineSecJob({
    id: "visitors.stale-record-review",
    category: "visitors",
    task: "visitors.stale-record-review",
    description:
      "Open visitors records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
