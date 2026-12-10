import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const eventReportsJobs = [  defineCeventJob({
    id: "event-reports.stale-record-review",
    category: "eventReports",
    task: "event-reports.stale-record-review",
    description:
      "Open event-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
