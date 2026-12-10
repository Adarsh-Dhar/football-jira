import {
  DAY,
  MINUTE,
  defineHrJob,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineHrJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished hr_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineHrJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending hr_event_outbox events through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineHrJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),
];
