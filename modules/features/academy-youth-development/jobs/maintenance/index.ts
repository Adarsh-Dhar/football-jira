import {
  defineAcademyJob,
  DAY,
  WEEK,
} from "../job.types.ts";

export const maintenanceJobs = [
  defineAcademyJob({
    id: "maintenance.audit-retention",
    category: "maintenance",
    task: "maintenance.audit-retention",
    description:
      "Apply approved retention and archival rules to audit records.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "maintenance.data-retention",
    category: "maintenance",
    task: "maintenance.data-retention",
    description:
      "Identify records eligible for retention, archival or deletion under policy.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "maintenance.expired-idempotency-cleanup",
    category: "maintenance",
    task: "maintenance.expired-idempotency-cleanup",
    description:
      "Remove expired idempotency records after their configured retention period.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "maintenance.failed-job-cleanup",
    category: "maintenance",
    task: "maintenance.failed-job-cleanup",
    description:
      "Identify obsolete or permanently failed job-run records for safe cleanup.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "maintenance.integration-log-cleanup",
    category: "maintenance",
    task: "maintenance.integration-log-cleanup",
    description:
      "Clean up integration logs according to approved retention rules.",
    intervalMs: WEEK,
  }),
];
