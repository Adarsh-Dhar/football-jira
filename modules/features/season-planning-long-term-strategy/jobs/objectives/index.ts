import {
  DAY,
  WEEK,
  defineSeasonJob,
} from "../job.types.ts";
export const objectivesJobs = [  defineSeasonJob({
    id: "objectives.stale-record-review",
    category: "objectives",
    task: "objectives.stale-record-review",
    description:
      "Open objectives records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
