import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const leaveRequestsJobs = [  defineHrJob({
    id: "leave-requests.stale-record-review",
    category: "leaveRequests",
    task: "leave-requests.stale-record-review",
    description:
      "Open leave-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
