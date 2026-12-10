import {
  DAY,
  defineSquadJob,
  MINUTE,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineSquadJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished squad_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineSquadJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending squad_event_outbox events and foreign outboxes through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineSquadJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),
];
