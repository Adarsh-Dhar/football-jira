import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const exitInterviewsJobs = [  defineRelJob({
    id: "exit-interviews.stale-record-review",
    category: "exitInterviews",
    task: "exit-interviews.stale-record-review",
    description:
      "Open exit-interviews records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
