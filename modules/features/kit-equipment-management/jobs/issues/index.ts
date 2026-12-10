import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const issuesJobs = [  defineKitJob({
    id: "issues.stale-record-review",
    category: "issues",
    task: "issues.stale-record-review",
    description:
      "Open issues records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
