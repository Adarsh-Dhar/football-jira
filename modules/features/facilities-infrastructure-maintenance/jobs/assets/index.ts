import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const assetsJobs = [  defineFacJob({
    id: "assets.stale-record-review",
    category: "assets",
    task: "assets.stale-record-review",
    description:
      "Open assets records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
