import {
  defineDependencyEngineJob,
  DAY,
} from "../job.types.ts";

export const eventTypeJobs = [
  defineDependencyEngineJob({
    id: "event-types.catalog-review",
    category: "event-types",
    task: "event-types.catalog-review",
    description:
      "Review retired event types still referenced by non-retired dependency rules.",
    intervalMs: DAY,
  }),

  defineDependencyEngineJob({
    id: "event-types.duplicate-event-key",
    category: "event-types",
    task: "event-types.duplicate-event-key",
    description:
      "Detect duplicate event_key values within a club's event-type catalog.",
    intervalMs: DAY,
  }),
];
