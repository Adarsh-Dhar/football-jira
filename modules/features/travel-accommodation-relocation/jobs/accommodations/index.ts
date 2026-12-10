import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const accommodationsJobs = [  defineAccomJob({
    id: "accommodations.stale-record-review",
    category: "accommodations",
    task: "accommodations.stale-record-review",
    description:
      "Open accommodations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
