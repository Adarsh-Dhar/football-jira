import {
  DAY,
  WEEK,
  defineMktgJob,
} from "../job.types.ts";
export const productionRequestsJobs = [  defineMktgJob({
    id: "production-requests.stale-record-review",
    category: "productionRequests",
    task: "production-requests.stale-record-review",
    description:
      "Open production-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
