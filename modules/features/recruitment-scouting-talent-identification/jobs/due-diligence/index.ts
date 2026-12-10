import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const dueDiligenceJobs = [  defineRecruitJob({
    id: "due-diligence.stale-record-review",
    category: "dueDiligence",
    task: "due-diligence.stale-record-review",
    description:
      "Open due-diligence records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
