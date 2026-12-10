import {
  DAY,
  WEEK,
  defineMediaJob,
} from "../job.types.ts";
export const mediaRequestsJobs = [  defineMediaJob({
    id: "media-requests.stale-record-review",
    category: "mediaRequests",
    task: "media-requests.stale-record-review",
    description:
      "Open media-requests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
