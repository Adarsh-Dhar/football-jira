import {
  DAY,
  WEEK,
  defineMediaJob,
} from "../job.types.ts";
export const pressConferencesJobs = [  defineMediaJob({
    id: "press-conferences.stale-record-review",
    category: "pressConferences",
    task: "press-conferences.stale-record-review",
    description:
      "Open press-conferences records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
