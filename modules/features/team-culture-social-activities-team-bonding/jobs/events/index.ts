import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const eventsJobs = [  defineCultureJob({
    id: "events.stale-record-review",
    category: "events",
    task: "events.stale-record-review",
    description:
      "Open events records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
