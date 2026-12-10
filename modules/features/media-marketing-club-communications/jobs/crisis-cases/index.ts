import {
  DAY,
  WEEK,
  defineMktgJob,
} from "../job.types.ts";
export const crisisCasesJobs = [  defineMktgJob({
    id: "crisis-cases.stale-record-review",
    category: "crisisCases",
    task: "crisis-cases.stale-record-review",
    description:
      "Open crisis-cases records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
