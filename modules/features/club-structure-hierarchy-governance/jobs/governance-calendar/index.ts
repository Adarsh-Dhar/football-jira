import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const governanceCalendarJobs = [  defineGovJob({
    id: "governance-calendar.stale-record-review",
    category: "governanceCalendar",
    task: "governance-calendar.stale-record-review",
    description:
      "Open governance-calendar records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
