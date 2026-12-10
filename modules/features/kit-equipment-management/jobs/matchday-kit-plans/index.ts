import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const matchdayKitPlansJobs = [  defineKitJob({
    id: "matchday-kit-plans.stale-record-review",
    category: "matchdayKitPlans",
    task: "matchday-kit-plans.stale-record-review",
    description:
      "Open matchday-kit-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
