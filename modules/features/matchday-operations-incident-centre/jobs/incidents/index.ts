import {
  DAY,
  WEEK,
  defineMdayJob,
} from "../job.types.ts";
export const incidentsJobs = [  defineMdayJob({
    id: "incidents.stale-record-review",
    category: "incidents",
    task: "incidents.stale-record-review",
    description:
      "Open incidents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
