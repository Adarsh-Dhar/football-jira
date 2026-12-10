import {
  defineDependencyEngineJob,
  DAY,
} from "../job.types.ts";

export const dependencyRuleJobs = [
  defineDependencyEngineJob({
    id: "dependency-rules.draft-review",
    category: "dependency-rules",
    task: "dependency-rules.draft-review",
    description:
      "Surface dependency rules stuck in draft for longer than 7 days.",
    intervalMs: DAY,
  }),

  defineDependencyEngineJob({
    id: "dependency-rules.orphaned-event-type",
    category: "dependency-rules",
    task: "dependency-rules.orphaned-event-type",
    description:
      "Find active rules with no event type or a retired/missing event type.",
    intervalMs: DAY,
  }),
];
