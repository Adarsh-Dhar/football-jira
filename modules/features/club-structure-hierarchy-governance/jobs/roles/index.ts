import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const rolesJobs = [  defineGovJob({
    id: "roles.stale-record-review",
    category: "roles",
    task: "roles.stale-record-review",
    description:
      "Open roles records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
