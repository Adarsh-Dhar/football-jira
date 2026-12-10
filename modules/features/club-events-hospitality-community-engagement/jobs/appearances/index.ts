import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const appearancesJobs = [  defineCeventJob({
    id: "appearances.stale-record-review",
    category: "appearances",
    task: "appearances.stale-record-review",
    description:
      "Open appearances records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
