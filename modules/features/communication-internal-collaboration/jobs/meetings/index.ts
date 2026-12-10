import {
  DAY,
  WEEK,
  defineCommsJob,
} from "../job.types.ts";
export const meetingsJobs = [  defineCommsJob({
    id: "meetings.stale-record-review",
    category: "meetings",
    task: "meetings.stale-record-review",
    description:
      "Open meetings records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
