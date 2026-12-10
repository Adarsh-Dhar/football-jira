import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const trialsJobs = [  defineRecruitJob({
    id: "trials.stale-record-review",
    category: "trials",
    task: "trials.stale-record-review",
    description:
      "Open trials records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
