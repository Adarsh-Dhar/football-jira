import {
  defineDependencyEngineJob,
  DAY,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineDependencyEngineJob({
    id: "maintenance.audit-retention",
    category: "maintenance",
    task: "maintenance.audit-retention",
    description:
      "Report dep_audit_logs records older than the 90-day retention window.",
    intervalMs: DAY,
  }),

  defineDependencyEngineJob({
    id: "maintenance.stale-occurrence-review",
    category: "maintenance",
    task: "maintenance.stale-occurrence-review",
    description:
      "Report received occurrences older than 30 days that never dispatched.",
    intervalMs: DAY,
  }),
];
