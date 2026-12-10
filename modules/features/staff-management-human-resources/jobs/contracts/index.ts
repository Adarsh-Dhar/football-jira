import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const contractsJobs = [  defineHrJob({
    id: "contracts.stale-record-review",
    category: "contracts",
    task: "contracts.stale-record-review",
    description:
      "Open contracts records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
