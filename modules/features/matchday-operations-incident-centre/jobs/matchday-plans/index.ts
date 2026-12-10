import {
  DAY,
  WEEK,
  defineMdayJob,
} from "../job.types.ts";
export const matchdayPlansJobs = [  defineMdayJob({
    id: "matchday-plans.stale-record-review",
    category: "matchdayPlans",
    task: "matchday-plans.stale-record-review",
    description:
      "Open matchday-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
