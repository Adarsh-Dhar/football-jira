import {
  DAY,
  WEEK,
  defineDiscJob,
} from "../job.types.ts";
export const fineFundEntriesJobs = [  defineDiscJob({
    id: "fine-fund-entries.record-count",
    category: "fineFundEntries",
    task: "fine-fund-entries.record-count",
    description:
      "Weekly row count for fine-fund-entries (capacity review).",
    intervalMs: WEEK,
  }),
];
