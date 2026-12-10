import {
  DAY,
  WEEK,
  defineSopJob,
} from "../job.types.ts";
export const proceduresJobs = [  defineSopJob({
    id: "procedures.stale-record-review",
    category: "procedures",
    task: "procedures.stale-record-review",
    description:
      "Open procedures records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
