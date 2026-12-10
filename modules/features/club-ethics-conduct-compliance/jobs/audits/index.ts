import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const auditsJobs = [  defineEthicsJob({
    id: "audits.stale-record-review",
    category: "audits",
    task: "audits.stale-record-review",
    description:
      "Open audits records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
