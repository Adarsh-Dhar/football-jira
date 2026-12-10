import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const tripsJobs = [  defineLogiJob({
    id: "trips.stale-record-review",
    category: "trips",
    task: "trips.stale-record-review",
    description:
      "Open trips records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
