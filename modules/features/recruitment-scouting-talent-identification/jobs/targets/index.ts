import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const targetsJobs = [  defineRecruitJob({
    id: "targets.stale-record-review",
    category: "targets",
    task: "targets.stale-record-review",
    description:
      "Open targets records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
