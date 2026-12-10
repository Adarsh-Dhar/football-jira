import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const budgetLinesJobs = [  defineFinJob({
    id: "budget-lines.record-count",
    category: "budgetLines",
    task: "budget-lines.record-count",
    description:
      "Weekly row count for budget-lines (capacity review).",
    intervalMs: WEEK,
  }),
];
