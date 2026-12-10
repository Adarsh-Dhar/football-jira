import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const financialReportsJobs = [  defineFinJob({
    id: "financial-reports.stale-record-review",
    category: "financialReports",
    task: "financial-reports.stale-record-review",
    description:
      "Open financial-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
