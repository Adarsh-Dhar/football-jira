import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const documentsJobs = [  defineHrJob({
    id: "documents.record-count",
    category: "documents",
    task: "documents.record-count",
    description:
      "Weekly row count for documents (capacity review).",
    intervalMs: WEEK,
  }),
];
