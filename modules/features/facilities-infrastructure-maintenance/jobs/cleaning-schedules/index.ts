import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const cleaningSchedulesJobs = [  defineFacJob({
    id: "cleaning-schedules.stale-record-review",
    category: "cleaningSchedules",
    task: "cleaning-schedules.stale-record-review",
    description:
      "Open cleaning-schedules records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
