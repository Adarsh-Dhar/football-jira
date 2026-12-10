import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const policiesJobs = [  defineEthicsJob({
    id: "policies.stale-record-review",
    category: "policies",
    task: "policies.stale-record-review",
    description:
      "Open policies records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
