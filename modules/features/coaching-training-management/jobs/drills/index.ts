import {
  DAY,
  defineCoachJob,
  WEEK,
} from "../job.types.ts";

export const drillJobs = [
  defineCoachJob({
    id: "drills.library-review",
    category: "drills",
    task: "drills.library-review",
    description:
      "Weekly review of drill library coverage by category.",
    intervalMs: WEEK,
  }),

  defineCoachJob({
    id: "drills.stale-drill-review",
    category: "drills",
    task: "drills.stale-drill-review",
    description:
      "Active drills not updated in over 180 days.",
    intervalMs: DAY,
  }),
];
