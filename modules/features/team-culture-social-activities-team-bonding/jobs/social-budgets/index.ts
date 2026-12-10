import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const socialBudgetsJobs = [  defineCultureJob({
    id: "social-budgets.record-count",
    category: "socialBudgets",
    task: "social-budgets.record-count",
    description:
      "Weekly row count for social-budgets (capacity review).",
    intervalMs: WEEK,
  }),
];
