import {
  DAY,
  WEEK,
  defineSopJob,
} from "../job.types.ts";
export const documentVersionsJobs = [  defineSopJob({
    id: "document-versions.record-count",
    category: "documentVersions",
    task: "document-versions.record-count",
    description:
      "Weekly row count for document-versions (capacity review).",
    intervalMs: WEEK,
  }),
];
