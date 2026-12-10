import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const reputationIncidentsJobs = [  definePprJob({
    id: "reputation-incidents.stale-record-review",
    category: "reputationIncidents",
    task: "reputation-incidents.stale-record-review",
    description:
      "Open reputation-incidents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
