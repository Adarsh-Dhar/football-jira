import {
  DAY,
  WEEK,
  defineSeasonJob,
} from "../job.types.ts";
export const budgetPlansJobs = [  defineSeasonJob({
    id: "budget-plans.stale-record-review",
    category: "budgetPlans",
    task: "budget-plans.stale-record-review",
    description:
      "Open budget-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
