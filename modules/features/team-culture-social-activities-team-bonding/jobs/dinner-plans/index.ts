import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const dinnerPlansJobs = [  defineCultureJob({
    id: "dinner-plans.stale-record-review",
    category: "dinnerPlans",
    task: "dinner-plans.stale-record-review",
    description:
      "Open dinner-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
