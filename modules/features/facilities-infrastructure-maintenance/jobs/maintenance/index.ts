import {
  DAY,
  HOUR,
  MINUTE,
  defineFacJob,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineFacJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report unpublished fac_event_outbox backlog size.",
    intervalMs: MINUTE,
  }),

  defineFacJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain pending fac_event_outbox events through the relay.",
    intervalMs: MINUTE,
    maxAttempts: 1,
  }),

  defineFacJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Weekly count of audit log volume for capacity review.",
    intervalMs: DAY,
  }),

  defineFacJob({
    id: "maintenance.foreign-outbox-drain",
    category: "maintenance",
    task: "maintenance.foreign-outbox-drain",
    description:
      "Drain sibling-module outboxes (fixtures, matchday squads) for operations review signals.",
    intervalMs: HOUR,
    maxAttempts: 1,
  }),
];
