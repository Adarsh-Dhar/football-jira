import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const approvalsJobs = [  defineRecruitJob({
    id: "approvals.stale-record-review",
    category: "approvals",
    task: "approvals.stale-record-review",
    description:
      "Open approvals records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
