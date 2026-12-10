import {
  DAY,
  WEEK,
  defineCommsJob,
} from "../job.types.ts";
export const announcementsJobs = [  defineCommsJob({
    id: "announcements.stale-record-review",
    category: "announcements",
    task: "announcements.stale-record-review",
    description:
      "Open announcements records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
