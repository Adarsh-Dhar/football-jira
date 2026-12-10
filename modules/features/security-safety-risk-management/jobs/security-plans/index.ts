import {
  DAY,
  WEEK,
  defineSecJob,
} from "../job.types.ts";
export const securityPlansJobs = [  defineSecJob({
    id: "security-plans.stale-record-review",
    category: "securityPlans",
    task: "security-plans.stale-record-review",
    description:
      "Open security-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
