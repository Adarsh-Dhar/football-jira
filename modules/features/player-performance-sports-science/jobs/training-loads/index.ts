import {
  DAY,
  HOUR,
  definePerfJob,
} from "../job.types.ts";

export const trainingLoadJobs = [
  definePerfJob({
    id: "training-loads.recent-ingestion",
    category: "trainingLoads",
    task: "training-loads.recent-ingestion",
    description:
      "Report training load records ingested in the last 24 hours.",
    intervalMs: HOUR,
  }),

  definePerfJob({
    id: "training-loads.weekly-coverage",
    category: "trainingLoads",
    task: "training-loads.weekly-coverage",
    description:
      "Count players with training load data in the last 7 days.",
    intervalMs: DAY,
  }),
];
