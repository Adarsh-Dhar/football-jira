import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const matchDocumentsJobs = [  defineCompJob({
    id: "match-documents.stale-record-review",
    category: "matchDocuments",
    task: "match-documents.stale-record-review",
    description:
      "Open match-documents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
