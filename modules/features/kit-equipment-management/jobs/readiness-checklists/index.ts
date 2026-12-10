import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const readinessChecklistsJobs = [  defineKitJob({
    id: "readiness-checklists.stale-record-review",
    category: "readinessChecklists",
    task: "readiness-checklists.stale-record-review",
    description:
      "Open readiness-checklists records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
