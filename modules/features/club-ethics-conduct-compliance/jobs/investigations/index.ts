import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const investigationsJobs = [  defineEthicsJob({
    id: "investigations.stale-record-review",
    category: "investigations",
    task: "investigations.stale-record-review",
    description:
      "Open investigations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
