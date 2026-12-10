import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const meetingsJobs = [  defineRecruitJob({
    id: "meetings.stale-record-review",
    category: "meetings",
    task: "meetings.stale-record-review",
    description:
      "Open meetings records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
