import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const grievancesJobs = [  defineHrJob({
    id: "grievances.stale-record-review",
    category: "grievances",
    task: "grievances.stale-record-review",
    description:
      "Open grievances records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
