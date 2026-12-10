import {
  defineDependencyEngineJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const dependencyJobs = [
  defineDependencyEngineJob({
    id: "dependencies.stale-waiting-review",
    category: "dependencies",
    task: "dependencies.stale-waiting-review",
    description:
      "Identify dependencies waiting longer than 14 days for escalation.",
    intervalMs: DAY,
  }),

  defineDependencyEngineJob({
    id: "dependencies.blocked-escalation",
    category: "dependencies",
    task: "dependencies.blocked-escalation",
    description:
      "Report blocked cross-department dependencies needing attention.",
    intervalMs: HOUR,
  }),

  defineDependencyEngineJob({
    id: "dependencies.status-reconciliation",
    category: "dependencies",
    task: "dependencies.status-reconciliation",
    description:
      "Summarise dependency status distribution per club for drift detection.",
    intervalMs: 6 * HOUR,
  }),
];
