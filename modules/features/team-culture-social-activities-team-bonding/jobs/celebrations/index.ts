import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const celebrationsJobs = [  defineCultureJob({
    id: "celebrations.stale-record-review",
    category: "celebrations",
    task: "celebrations.stale-record-review",
    description:
      "Open celebrations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
