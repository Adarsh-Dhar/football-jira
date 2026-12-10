import {
  DAY,
  defineTactJob,
} from "../job.types.ts";

export const decisionJobs = [
  defineTactJob({
    id: "decisions.pending-decision-review",
    category: "decisions",
    task: "decisions.pending-decision-review",
    description:
      "Proposed decisions awaiting a decision for more than 14 days.",
    intervalMs: DAY,
  }),
];
