import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const grievancesJobs = [  defineWelfJob({
    id: "grievances.stale-record-review",
    category: "grievances",
    task: "grievances.stale-record-review",
    description:
      "Open grievances records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
