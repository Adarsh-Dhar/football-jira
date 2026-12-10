import {
  DAY,
  MINUTE,
  defineCultureJob,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineCultureJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished culture_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineCultureJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending culture_event_outbox events through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineCultureJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),
];
