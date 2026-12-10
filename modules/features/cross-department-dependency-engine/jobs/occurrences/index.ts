import {
  defineDependencyEngineJob,
  HOUR,
  MINUTE,
} from "../job.types.ts";

export const occurrenceJobs = [
  defineDependencyEngineJob({
    id: "occurrences.pending-dispatch",
    category: "occurrences",
    task: "occurrences.pending-dispatch",
    description:
      "Dispatch due received occurrences to downstream departments.",
    intervalMs: MINUTE,
  }),

  defineDependencyEngineJob({
    id: "occurrences.failed-retry",
    category: "occurrences",
    task: "occurrences.failed-retry",
    description:
      "Requeue failed occurrences for another dispatch attempt.",
    intervalMs: 5 * MINUTE,
  }),

  defineDependencyEngineJob({
    id: "occurrences.backlog-monitor",
    category: "occurrences",
    task: "occurrences.backlog-monitor",
    description:
      "Report occurrences received but not dispatched within 1 hour.",
    intervalMs: HOUR,
  }),
];
