import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const expenseReportsJobs = [  defineFinJob({
    id: "expense-reports.stale-record-review",
    category: "expenseReports",
    task: "expense-reports.stale-record-review",
    description:
      "Open expense-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
