import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const contractDiscussionsJobs = [  defineRelJob({
    id: "contract-discussions.stale-record-review",
    category: "contractDiscussions",
    task: "contract-discussions.stale-record-review",
    description:
      "Open contract-discussions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
