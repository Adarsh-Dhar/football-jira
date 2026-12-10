import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const eventsJobs = [  defineCeventJob({
    id: "events.stale-record-review",
    category: "events",
    task: "events.stale-record-review",
    description:
      "Open events records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
