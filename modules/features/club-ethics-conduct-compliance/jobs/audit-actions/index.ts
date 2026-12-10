import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const auditActionsJobs = [  defineEthicsJob({
    id: "audit-actions.stale-record-review",
    category: "auditActions",
    task: "audit-actions.stale-record-review",
    description:
      "Open audit-actions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
