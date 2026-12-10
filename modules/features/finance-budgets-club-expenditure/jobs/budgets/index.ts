import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const budgetsJobs = [  defineFinJob({
    id: "budgets.stale-record-review",
    category: "budgets",
    task: "budgets.stale-record-review",
    description:
      "Open budgets records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
