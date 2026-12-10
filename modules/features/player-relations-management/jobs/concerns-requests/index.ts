import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const concernsRequestsJobs = [  defineRelJob({
    id: "concerns-requests.stale-record-review",
    category: "concernsRequests",
    task: "concerns-requests.stale-record-review",
    description:
      "Open concerns-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
