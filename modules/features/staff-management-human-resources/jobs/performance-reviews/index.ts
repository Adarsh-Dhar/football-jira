import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const performanceReviewsJobs = [  defineHrJob({
    id: "performance-reviews.stale-record-review",
    category: "performanceReviews",
    task: "performance-reviews.stale-record-review",
    description:
      "Open performance-reviews records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
