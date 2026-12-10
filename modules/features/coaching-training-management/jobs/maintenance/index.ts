import {
  DAY,
  defineCoachJob,
  HOUR,
  MINUTE,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineCoachJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished coach_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineCoachJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending coach_event_outbox events through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineCoachJob({
    id: "maintenance.foreign-outbox-drain",
    category: "maintenance",
    task: "maintenance.foreign-outbox-drain",
    description:
      "Drain sibling-module outboxes (fixtures, injuries) for training-review signals.",
    intervalMs: HOUR,
    maxAttempts: 1,
  }),

  defineCoachJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),
];
