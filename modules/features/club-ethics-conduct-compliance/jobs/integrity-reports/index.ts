import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const integrityReportsJobs = [  defineEthicsJob({
    id: "integrity-reports.stale-record-review",
    category: "integrityReports",
    task: "integrity-reports.stale-record-review",
    description:
      "Open integrity-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
