import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const declarationsJobs = [  defineEthicsJob({
    id: "declarations.stale-record-review",
    category: "declarations",
    task: "declarations.stale-record-review",
    description:
      "Open declarations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
