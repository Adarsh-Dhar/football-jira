import {
  DAY,
  WEEK,
  defineSopJob,
} from "../job.types.ts";
export const documentsJobs = [  defineSopJob({
    id: "documents.stale-record-review",
    category: "documents",
    task: "documents.stale-record-review",
    description:
      "Open documents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
