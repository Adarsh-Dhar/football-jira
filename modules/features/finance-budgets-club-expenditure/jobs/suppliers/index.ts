import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const suppliersJobs = [  defineFinJob({
    id: "suppliers.stale-record-review",
    category: "suppliers",
    task: "suppliers.stale-record-review",
    description:
      "Open suppliers records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
