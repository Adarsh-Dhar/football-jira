import {
  defineCommandCentreJob,
  DAY,
  WEEK,
} from "../job.types.ts";

export const kpiJobs = [
  defineCommandCentreJob({
    id: "kpis.target-review",
    category: "kpis",
    task: "kpis.target-review",
    description:
      "Find active KPIs that have met or exceeded their target value.",
    intervalMs: DAY,
  }),

  defineCommandCentreJob({
    id: "kpis.stale-kpi-review",
    category: "kpis",
    task: "kpis.stale-kpi-review",
    description:
      "Identify active KPIs not updated within the last 30 days.",
    intervalMs: WEEK,
  }),
];
