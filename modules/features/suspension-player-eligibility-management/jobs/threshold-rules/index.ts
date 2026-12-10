import { WEEK, defineEligJob } from "../job.types.ts";

export const thresholdRuleJobs = [
  defineEligJob({
    id: "threshold-rules.draft-review",
    category: "thresholdRules",
    task: "threshold-rules.draft-review",
    description:
      "Review threshold rule drafts that have waited over 14 days for approval.",
    intervalMs: WEEK,
  }),
];
