import {
  DAY,
  defineSquadJob,
} from "../job.types.ts";

export const availabilityJobs = [
  defineSquadJob({
    id: "availability.long-term-unavailable",
    category: "availability",
    task: "availability.long-term-unavailable",
    description:
      "Players unavailable for more than 60 days need medical/selection review.",
    intervalMs: DAY,
  }),

  defineSquadJob({
    id: "availability.stale-current",
    category: "availability",
    task: "availability.stale-current",
    description:
      "Current availability records older than 180 days may be stale.",
    intervalMs: DAY,
  }),
];
