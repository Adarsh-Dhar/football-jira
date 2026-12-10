import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const eligibilityChecksJobs = [  defineCompJob({
    id: "eligibility-checks.stale-record-review",
    category: "eligibilityChecks",
    task: "eligibility-checks.stale-record-review",
    description:
      "Open eligibility-checks records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
