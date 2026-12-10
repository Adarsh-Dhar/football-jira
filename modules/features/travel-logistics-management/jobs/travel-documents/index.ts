import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const travelDocumentsJobs = [  defineLogiJob({
    id: "travel-documents.stale-record-review",
    category: "travelDocuments",
    task: "travel-documents.stale-record-review",
    description:
      "Open travel-documents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
