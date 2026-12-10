import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const medicalRequestsJobs = [  defineRecruitJob({
    id: "medical-requests.stale-record-review",
    category: "medicalRequests",
    task: "medical-requests.stale-record-review",
    description:
      "Open medical-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
