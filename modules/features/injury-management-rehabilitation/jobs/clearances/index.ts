import {
  DAY,
  WEEK,
  defineInjuryJob,
} from "../job.types.ts";

export const clearanceJobs = [
  defineInjuryJob({
    id: "clearances.pending-review",
    category: "clearances",
    task: "clearances.pending-review",
    description:
      "Clearance requests pending for more than 3 days.",
    intervalMs: DAY,
  }),

  defineInjuryJob({
    id: "clearances.stale-pending",
    category: "clearances",
    task: "clearances.stale-pending",
    description:
      "Clearance requests pending for more than 14 days.",
    intervalMs: WEEK,
  }),
];
