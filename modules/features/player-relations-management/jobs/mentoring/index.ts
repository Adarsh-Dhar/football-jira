import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const mentoringJobs = [  defineRelJob({
    id: "mentoring.stale-record-review",
    category: "mentoring",
    task: "mentoring.stale-record-review",
    description:
      "Open mentoring records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
