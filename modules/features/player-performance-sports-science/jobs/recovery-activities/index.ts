import {
  DAY,
  HOUR,
  definePerfJob,
} from "../job.types.ts";

export const recoveryActivityJobs = [
  definePerfJob({
    id: "recovery-activities.upcoming",
    category: "recoveryActivities",
    task: "recovery-activities.upcoming",
    description:
      "Identify recovery activities scheduled in the next 48 hours.",
    intervalMs: HOUR,
  }),

  definePerfJob({
    id: "recovery-activities.stale-scheduled",
    category: "recoveryActivities",
    task: "recovery-activities.stale-scheduled",
    description:
      "Flag recovery activities still scheduled 24h after their slot.",
    intervalMs: DAY,
  }),
];
