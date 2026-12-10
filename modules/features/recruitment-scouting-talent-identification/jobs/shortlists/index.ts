import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const shortlistsJobs = [  defineRecruitJob({
    id: "shortlists.stale-record-review",
    category: "shortlists",
    task: "shortlists.stale-record-review",
    description:
      "Open shortlists records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
