import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const departmentTransfersJobs = [  defineHrJob({
    id: "department-transfers.stale-record-review",
    category: "departmentTransfers",
    task: "department-transfers.stale-record-review",
    description:
      "Open department-transfers records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
