import {
  DAY,
  WEEK,
  defineSopJob,
} from "../job.types.ts";
export const templatesJobs = [  defineSopJob({
    id: "templates.stale-record-review",
    category: "templates",
    task: "templates.stale-record-review",
    description:
      "Open templates records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
