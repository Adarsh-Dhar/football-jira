import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const feedbackSessionsJobs = [  defineRelJob({
    id: "feedback-sessions.stale-record-review",
    category: "feedbackSessions",
    task: "feedback-sessions.stale-record-review",
    description:
      "Open feedback-sessions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
