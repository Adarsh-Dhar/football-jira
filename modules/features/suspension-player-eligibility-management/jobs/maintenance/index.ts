import { HOUR, MINUTE, WEEK, defineEligJob } from "../job.types.ts";

export const maintenanceJobs = [
  defineEligJob({
    id: "maintenance.outbox-backlog",
    category: "maintenance",
    task: "maintenance.outbox-backlog",
    description:
      "Report pending and failed elig_event_outbox backlog counts.",
    intervalMs: HOUR,
  }),

  defineEligJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Drain elig_event_outbox through the module event runtime.",
    intervalMs: MINUTE,
  }),

  defineEligJob({
    id: "maintenance.audit-log-review",
    category: "maintenance",
    task: "maintenance.audit-log-review",
    description:
      "Count elig_audit_logs entries written in the last 7 days.",
    intervalMs: WEEK,
  }),
];
