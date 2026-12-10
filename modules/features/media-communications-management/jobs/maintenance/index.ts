import {
  DAY,
  MINUTE,
  defineMediaJob,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineMediaJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished media_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineMediaJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending media_event_outbox events through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineMediaJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),
];
