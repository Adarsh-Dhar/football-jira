import {
  DAY,
  defineTactJob,
  HOUR,
} from "../job.types.ts";

export const oppositionAnalysisJobs = [
  defineTactJob({
    id: "opposition-analyses.missing-analysis",
    category: "oppositionAnalyses",
    task: "opposition-analyses.missing-analysis",
    description:
      "Fixtures within 7 days with no opposition analysis.",
    intervalMs: DAY,
  }),

  defineTactJob({
    id: "opposition-analyses.stale-analysis-review",
    category: "oppositionAnalyses",
    task: "opposition-analyses.stale-analysis-review",
    description:
      "Opposition analyses older than 30 days for upcoming fixtures.",
    intervalMs: HOUR,
  }),
];
