import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const travelSafetyPlansJobs = [  defineLogiJob({
    id: "travel-safety-plans.stale-record-review",
    category: "travelSafetyPlans",
    task: "travel-safety-plans.stale-record-review",
    description:
      "Open travel-safety-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
