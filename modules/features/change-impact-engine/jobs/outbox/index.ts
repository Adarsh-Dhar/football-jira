import { defineImpactJob, MINUTE } from "../job.types.ts";

export const outboxJobs = [
  defineImpactJob({
    id: "outbox.dispatch-pending",
    category: "outbox",
    task: "outbox.dispatch-pending",
    description:
      "Dispatch pending impact_event_outbox rows to subscribers.",
    intervalMs: MINUTE,
    runOnStart: true,
  }),
];
