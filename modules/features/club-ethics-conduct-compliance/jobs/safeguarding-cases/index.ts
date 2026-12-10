import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const safeguardingCasesJobs = [  defineEthicsJob({
    id: "safeguarding-cases.stale-record-review",
    category: "safeguardingCases",
    task: "safeguarding-cases.stale-record-review",
    description:
      "Open safeguarding-cases records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
