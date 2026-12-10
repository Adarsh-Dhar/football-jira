import {
  DAY,
  WEEK,
  defineCommsJob,
} from "../job.types.ts";
export const sharedDocumentsJobs = [  defineCommsJob({
    id: "shared-documents.stale-record-review",
    category: "sharedDocuments",
    task: "shared-documents.stale-record-review",
    description:
      "Open shared-documents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
