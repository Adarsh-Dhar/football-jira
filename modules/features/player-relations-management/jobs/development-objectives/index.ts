import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const developmentObjectivesJobs = [  defineRelJob({
    id: "development-objectives.stale-record-review",
    category: "developmentObjectives",
    task: "development-objectives.stale-record-review",
    description:
      "Open development-objectives records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
