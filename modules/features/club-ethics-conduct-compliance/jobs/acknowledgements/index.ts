import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const acknowledgementsJobs = [  defineEthicsJob({
    id: "acknowledgements.record-count",
    category: "acknowledgements",
    task: "acknowledgements.record-count",
    description:
      "Weekly row count for acknowledgements (capacity review).",
    intervalMs: WEEK,
  }),
];
