import { DAY, defineEligJob } from "../job.types.ts";

export const suspensionMatchJobs = [
  defineEligJob({
    id: "suspension-matches.unserved-review",
    category: "suspensionMatches",
    task: "suspension-matches.unserved-review",
    description:
      "Review suspension match records still unserved on open suspensions.",
    intervalMs: DAY,
  }),
];
