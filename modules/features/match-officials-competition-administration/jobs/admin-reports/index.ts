import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const adminReportsJobs = [  defineCompJob({
    id: "admin-reports.stale-record-review",
    category: "adminReports",
    task: "admin-reports.stale-record-review",
    description:
      "Open admin-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
