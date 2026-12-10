import { DAY, defineEligJob } from "../job.types.ts";

export const eligibilityCheckJobs = [
  defineEligJob({
    id: "eligibility-checks.warning-review",
    category: "eligibilityChecks",
    task: "eligibility-checks.warning-review",
    description:
      "Review ineligible and warning eligibility checks recorded in the last 7 days.",
    intervalMs: DAY,
  }),
];
