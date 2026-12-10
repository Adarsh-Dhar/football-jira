import {
  DAY,
  definePerfJob,
} from "../job.types.ts";

export const fitnessResultJobs = [
  definePerfJob({
    id: "fitness-results.missing-for-completed-tests",
    category: "fitnessResults",
    task: "fitness-results.missing-for-completed-tests",
    description:
      "Flag completed fitness tests with no recorded results.",
    intervalMs: DAY,
  }),
];
