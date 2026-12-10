import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const staffJobs = [  defineHrJob({
    id: "staff.stale-record-review",
    category: "staff",
    task: "staff.stale-record-review",
    description:
      "Open staff records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
