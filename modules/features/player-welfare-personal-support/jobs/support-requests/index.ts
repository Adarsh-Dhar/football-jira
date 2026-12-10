import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const supportRequestsJobs = [  defineWelfJob({
    id: "support-requests.stale-record-review",
    category: "supportRequests",
    task: "support-requests.stale-record-review",
    description:
      "Open support-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
