import {
  DAY,
  definePerfJob,
} from "../job.types.ts";

export const reviewMeetingJobs = [
  definePerfJob({
    id: "review-meetings.upcoming",
    category: "reviewMeetings",
    task: "review-meetings.upcoming",
    description:
      "Identify review meetings scheduled in the next 7 days.",
    intervalMs: DAY,
  }),

  definePerfJob({
    id: "review-meetings.unheld",
    category: "reviewMeetings",
    task: "review-meetings.unheld",
    description:
      "Flag scheduled review meetings whose date has passed.",
    intervalMs: DAY,
  }),
];
