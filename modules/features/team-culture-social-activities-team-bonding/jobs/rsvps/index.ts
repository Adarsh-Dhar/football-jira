import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const rsvpsJobs = [  defineCultureJob({
    id: "rsvps.stale-record-review",
    category: "rsvps",
    task: "rsvps.stale-record-review",
    description:
      "Open rsvps records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
