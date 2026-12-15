import {
  DAY,
  HOUR,
  MINUTE,
  defineLogiJob,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineLogiJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished logi_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineLogiJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending logi_event_outbox events through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineLogiJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),

  defineLogiJob({
    id: "maintenance.foreign-outbox-drain",
    category: "maintenance",
    task: "maintenance.foreign-outbox-drain",
    description:
      "Drain sibling-module outboxes (fixtures, matchday squads) for operations review signals.",
    intervalMs: HOUR,
    maxAttempts: 1,
  }),
];
