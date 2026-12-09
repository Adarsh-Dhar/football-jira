import {
  defineAcademyJob,
  DAY,
} from "../job.types.ts";

export const placementJobs = [
  defineAcademyJob({
    id: "placements.end-date-review",
    category: "placements",
    task: "placements.end-date-review",
    description:
      "Review active placements that are ending or past their end date.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "placements.pending-approval-review",
    category: "placements",
    task: "placements.pending-approval-review",
    description:
      "Identify proposed placements awaiting approval.",
    intervalMs: DAY,
  }),
];
