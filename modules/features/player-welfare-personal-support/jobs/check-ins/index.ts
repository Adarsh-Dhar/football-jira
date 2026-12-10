import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const checkInsJobs = [  defineWelfJob({
    id: "check-ins.stale-record-review",
    category: "checkIns",
    task: "check-ins.stale-record-review",
    description:
      "Open check-ins records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
