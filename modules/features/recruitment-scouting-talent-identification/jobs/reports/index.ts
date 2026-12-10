import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const reportsJobs = [  defineRecruitJob({
    id: "reports.stale-record-review",
    category: "reports",
    task: "reports.stale-record-review",
    description:
      "Open reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
