import {
  DAY,
  WEEK,
  defineAiopsJob,
} from "../job.types.ts";
export const queriesJobs = [  defineAiopsJob({
    id: "queries.stale-record-review",
    category: "queries",
    task: "queries.stale-record-review",
    description:
      "Open queries records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
