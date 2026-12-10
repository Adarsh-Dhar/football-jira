import {
  DAY,
  defineTactJob,
} from "../job.types.ts";

export const decisionOptionJobs = [
  defineTactJob({
    id: "decision-options.optionless-decision-review",
    category: "decisionOptions",
    task: "decision-options.optionless-decision-review",
    description:
      "Proposed decisions with no options recorded for review.",
    intervalMs: DAY,
  }),
];
