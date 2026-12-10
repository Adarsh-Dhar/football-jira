import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const reservationsJobs = [  defineAccomJob({
    id: "reservations.stale-record-review",
    category: "reservations",
    task: "reservations.stale-record-review",
    description:
      "Open reservations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
