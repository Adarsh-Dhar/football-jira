import {
  DAY,
  WEEK,
  defineSopJob,
} from "../job.types.ts";
export const checklistsJobs = [  defineSopJob({
    id: "checklists.stale-record-review",
    category: "checklists",
    task: "checklists.stale-record-review",
    description:
      "Open checklists records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
