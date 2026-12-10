import {
  DAY,
  WEEK,
  defineAutomJob,
} from "../job.types.ts";
export const automationRulesJobs = [  defineAutomJob({
    id: "automation-rules.stale-record-review",
    category: "automationRules",
    task: "automation-rules.stale-record-review",
    description:
      "Open automation-rules records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
