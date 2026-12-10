import {
  DAY,
  defineMedpJob,
  HOUR,
  MINUTE,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineMedpJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description: "Report unpublished medp_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineMedpJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description: "Drain pending medp_event_outbox events through the relay.",
    intervalMs: MINUTE,
  }),

  defineMedpJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),
];
