import {
  defineCommandCentreJob,
  MINUTE,
  DAY,
} from "../job.types.ts";

export const reportJobs = [
  defineCommandCentreJob({
    id: "reports.requested-report-processing",
    category: "reports",
    task: "reports.requested-report-processing",
    description:
      "Generate cmd_reports rows still in 'requested' status (covers missed event delivery).",
    intervalMs: MINUTE,
    timeoutMs: 5 * 60_000,
  }),

  defineCommandCentreJob({
    id: "reports.failed-report-review",
    category: "reports",
    task: "reports.failed-report-review",
    description:
      "Identify failed reports for operator review and retry.",
    intervalMs: DAY,
  }),
];
