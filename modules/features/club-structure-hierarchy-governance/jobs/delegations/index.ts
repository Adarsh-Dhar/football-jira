import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const delegationsJobs = [  defineGovJob({
    id: "delegations.stale-record-review",
    category: "delegations",
    task: "delegations.stale-record-review",
    description:
      "Open delegations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
