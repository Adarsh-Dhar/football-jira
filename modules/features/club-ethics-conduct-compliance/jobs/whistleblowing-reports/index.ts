import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const whistleblowingReportsJobs = [  defineEthicsJob({
    id: "whistleblowing-reports.stale-record-review",
    category: "whistleblowingReports",
    task: "whistleblowing-reports.stale-record-review",
    description:
      "Open whistleblowing-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
