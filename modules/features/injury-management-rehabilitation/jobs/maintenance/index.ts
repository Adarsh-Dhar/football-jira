import {
  DAY,
  defineInjuryJob,
  MINUTE,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineInjuryJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished injury_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineInjuryJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending injury_event_outbox events through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineInjuryJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),
];
