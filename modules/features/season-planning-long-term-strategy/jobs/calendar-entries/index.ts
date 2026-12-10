import {
  DAY,
  WEEK,
  defineSeasonJob,
} from "../job.types.ts";
export const calendarEntriesJobs = [  defineSeasonJob({
    id: "calendar-entries.stale-record-review",
    category: "calendarEntries",
    task: "calendar-entries.stale-record-review",
    description:
      "Open calendar-entries records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
