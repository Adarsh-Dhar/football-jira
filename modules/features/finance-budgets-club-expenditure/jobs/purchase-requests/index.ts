import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const purchaseRequestsJobs = [  defineFinJob({
    id: "purchase-requests.stale-record-review",
    category: "purchaseRequests",
    task: "purchase-requests.stale-record-review",
    description:
      "Open purchase-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
