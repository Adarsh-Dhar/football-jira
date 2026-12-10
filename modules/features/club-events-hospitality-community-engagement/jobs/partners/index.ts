import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const partnersJobs = [  defineCeventJob({
    id: "partners.stale-record-review",
    category: "partners",
    task: "partners.stale-record-review",
    description:
      "Open partners records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
