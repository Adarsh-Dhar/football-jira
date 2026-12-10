import {
  DAY,
  WEEK,
  defineMktgJob,
} from "../job.types.ts";
export const interviewsJobs = [  defineMktgJob({
    id: "interviews.stale-record-review",
    category: "interviews",
    task: "interviews.stale-record-review",
    description:
      "Open interviews records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
