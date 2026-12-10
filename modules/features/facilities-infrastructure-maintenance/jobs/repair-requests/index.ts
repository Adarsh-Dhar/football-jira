import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const repairRequestsJobs = [  defineFacJob({
    id: "repair-requests.stale-record-review",
    category: "repairRequests",
    task: "repair-requests.stale-record-review",
    description:
      "Open repair-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
