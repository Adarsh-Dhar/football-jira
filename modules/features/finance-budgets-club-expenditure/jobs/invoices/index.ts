import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const invoicesJobs = [  defineFinJob({
    id: "invoices.stale-record-review",
    category: "invoices",
    task: "invoices.stale-record-review",
    description:
      "Open invoices records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
