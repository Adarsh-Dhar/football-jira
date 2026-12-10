import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const fineFundLedgerJobs = [  defineFinJob({
    id: "fine-fund-ledger.record-count",
    category: "fineFundLedger",
    task: "fine-fund-ledger.record-count",
    description:
      "Weekly row count for fine-fund-ledger (capacity review).",
    intervalMs: WEEK,
  }),
];
