import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const boardReportsJobs = [  defineGovJob({
    id: "board-reports.stale-record-review",
    category: "boardReports",
    task: "board-reports.stale-record-review",
    description:
      "Open board-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
