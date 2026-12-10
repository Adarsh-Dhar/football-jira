import { defineImpactJob, DAY } from "../job.types.ts";

export const maintenanceJobs = [
  defineImpactJob({
    id: "maintenance.outbox-cleanup",
    category: "maintenance",
    task: "maintenance.outbox-cleanup",
    description:
      "Remove published outbox rows past the retention window.",
    intervalMs: DAY,
  }),
];
