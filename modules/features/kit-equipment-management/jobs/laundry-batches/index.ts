import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const laundryBatchesJobs = [  defineKitJob({
    id: "laundry-batches.stale-record-review",
    category: "laundryBatches",
    task: "laundry-batches.stale-record-review",
    description:
      "Open laundry-batches records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
