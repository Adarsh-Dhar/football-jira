import {
  defineDependencyEngineJob,
  MINUTE,
} from "../job.types.ts";

export const integrationJobs = [
  defineDependencyEngineJob({
    id: "integrations.outbox-dispatch",
    category: "integrations",
    task: "integrations.outbox-dispatch",
    description:
      "Relay pending dep_event_outbox records to registered consumers with retry.",
    intervalMs: MINUTE,
  }),

  defineDependencyEngineJob({
    id: "integrations.outbox-health",
    category: "integrations",
    task: "integrations.outbox-health",
    description:
      "Report dep_event_outbox records pending longer than 5 minutes.",
    intervalMs: 5 * MINUTE,
  }),
];
