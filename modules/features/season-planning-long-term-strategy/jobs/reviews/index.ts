import {
  DAY,
  WEEK,
  defineSeasonJob,
} from "../job.types.ts";
export const reviewsJobs = [  defineSeasonJob({
    id: "reviews.stale-record-review",
    category: "reviews",
    task: "reviews.stale-record-review",
    description:
      "Open reviews records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
