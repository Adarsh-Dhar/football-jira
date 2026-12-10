import {
  defineDepartmentManagementJob,
  DAY,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineDepartmentManagementJob({
    id: "maintenance.audit-retention-review",
    category: "maintenance",
    task: "maintenance.audit-retention-review",
    description:
      "Count audit records older than the 365-day retention window.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "maintenance.reference-data-review",
    category: "maintenance",
    task: "maintenance.reference-data-review",
    description:
      "Review inactive or orphaned department reference data rows.",
    intervalMs: DAY,
  }),
];
