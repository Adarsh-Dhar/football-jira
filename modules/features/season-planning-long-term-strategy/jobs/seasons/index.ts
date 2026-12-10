import {
  DAY,
  WEEK,
  defineSeasonJob,
} from "../job.types.ts";
export const seasonsJobs = [  defineSeasonJob({
    id: "seasons.stale-record-review",
    category: "seasons",
    task: "seasons.stale-record-review",
    description:
      "Open seasons records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
