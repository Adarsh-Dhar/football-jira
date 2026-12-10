import {
  defineCommandCentreJob,
  MINUTE,
  DAY,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineCommandCentreJob({
    id: "maintenance.outbox-dispatch",
    category: "maintenance",
    task: "maintenance.outbox-dispatch",
    description:
      "Relay unpublished cmd_event_outbox events to registered handlers.",
    intervalMs: MINUTE,
    timeoutMs: 60_000,
  }),

  defineCommandCentreJob({
    id: "maintenance.audit-retention",
    category: "maintenance",
    task: "maintenance.audit-retention",
    description:
      "Identify cmd_audit_logs records eligible for retention review.",
    intervalMs: DAY,
  }),

  defineCommandCentreJob({
    id: "maintenance.event-outbox-cleanup",
    category: "maintenance",
    task: "maintenance.event-outbox-cleanup",
    description:
      "Remove published outbox rows older than the retention window.",
    intervalMs: DAY,
  }),
];
