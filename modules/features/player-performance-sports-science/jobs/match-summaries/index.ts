import {
  DAY,
  definePerfJob,
} from "../job.types.ts";

export const matchSummaryJobs = [
  definePerfJob({
    id: "match-summaries.pending-ref",
    category: "matchSummaries",
    task: "match-summaries.pending-ref",
    description:
      "Flag match performance summaries missing a summary reference.",
    intervalMs: DAY,
  }),
];
