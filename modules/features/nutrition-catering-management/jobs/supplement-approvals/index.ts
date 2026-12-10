import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const supplementApprovalsJobs = [  defineNutrJob({
    id: "supplement-approvals.stale-record-review",
    category: "supplementApprovals",
    task: "supplement-approvals.stale-record-review",
    description:
      "Open supplement-approvals records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
