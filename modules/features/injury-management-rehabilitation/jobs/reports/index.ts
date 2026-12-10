import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const reportJobs = [
  defineInjuryJob({
    id: "reports.stale-request",
    category: "reports",
    task: "reports.stale-request",
    description:
      "Report requests still 'requested' older than 7 days.",
    intervalMs: DAY,
  }),
];
