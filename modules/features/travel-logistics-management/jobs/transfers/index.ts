import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const transfersJobs = [  defineLogiJob({
    id: "transfers.stale-record-review",
    category: "transfers",
    task: "transfers.stale-record-review",
    description:
      "Open transfers records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
