import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const contentCalendarJobs = [  definePprJob({
    id: "content-calendar.stale-record-review",
    category: "contentCalendar",
    task: "content-calendar.stale-record-review",
    description:
      "Open content-calendar records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
