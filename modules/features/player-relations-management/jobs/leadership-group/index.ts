import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const leadershipGroupJobs = [  defineRelJob({
    id: "leadership-group.stale-record-review",
    category: "leadershipGroup",
    task: "leadership-group.stale-record-review",
    description:
      "Open leadership-group records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
