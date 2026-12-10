import {
  DAY,
  WEEK,
  defineSeasonJob,
} from "../job.types.ts";
export const initiativesJobs = [  defineSeasonJob({
    id: "initiatives.stale-record-review",
    category: "initiatives",
    task: "initiatives.stale-record-review",
    description:
      "Open initiatives records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
