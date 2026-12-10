import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const relocationCasesJobs = [  defineAccomJob({
    id: "relocation-cases.stale-record-review",
    category: "relocationCases",
    task: "relocation-cases.stale-record-review",
    description:
      "Open relocation-cases records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
