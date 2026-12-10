import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const expensesJobs = [  defineCultureJob({
    id: "expenses.record-count",
    category: "expenses",
    task: "expenses.record-count",
    description:
      "Weekly row count for expenses (capacity review).",
    intervalMs: WEEK,
  }),
];
