import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const maintenanceSchedulesJobs = [  defineFacJob({
    id: "maintenance-schedules.stale-record-review",
    category: "maintenanceSchedules",
    task: "maintenance-schedules.stale-record-review",
    description:
      "Open maintenance-schedules records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
