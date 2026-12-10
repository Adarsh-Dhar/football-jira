import {
  DAY,
  WEEK,
  defineMktgJob,
} from "../job.types.ts";
export const performanceReportsJobs = [  defineMktgJob({
    id: "performance-reports.stale-record-review",
    category: "performanceReports",
    task: "performance-reports.stale-record-review",
    description:
      "Open performance-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
