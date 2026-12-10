import {
  DAY,
  HOUR,
  definePerfJob,
} from "../job.types.ts";

export const workloadAlertJobs = [
  definePerfJob({
    id: "workload-alerts.open-review",
    category: "workloadAlerts",
    task: "workload-alerts.open-review",
    description:
      "Report open and acknowledged workload alerts.",
    intervalMs: HOUR,
  }),

  definePerfJob({
    id: "workload-alerts.stale-open",
    category: "workloadAlerts",
    task: "workload-alerts.stale-open",
    description:
      "Flag workload alerts still open after 48 hours.",
    intervalMs: DAY,
  }),
];
