import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const bookingsJobs = [  defineLogiJob({
    id: "bookings.stale-record-review",
    category: "bookings",
    task: "bookings.stale-record-review",
    description:
      "Open bookings records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
