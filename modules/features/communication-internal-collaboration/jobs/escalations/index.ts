import {
  DAY,
  WEEK,
  defineCommsJob,
} from "../job.types.ts";
export const escalationsJobs = [  defineCommsJob({
    id: "escalations.stale-record-review",
    category: "escalations",
    task: "escalations.stale-record-review",
    description:
      "Open escalations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
