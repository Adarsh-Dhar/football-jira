import { defineImpactJob, DAY } from "../job.types.ts";

export const ruleJobs = [
  defineImpactJob({
    id: "rules.disabled-review",
    category: "rules",
    task: "rules.disabled-review",
    description:
      "Review disabled impact rules for possible reactivation.",
    intervalMs: DAY,
  }),
];
