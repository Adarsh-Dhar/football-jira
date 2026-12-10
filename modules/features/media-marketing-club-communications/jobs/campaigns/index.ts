import {
  DAY,
  WEEK,
  defineMktgJob,
} from "../job.types.ts";
export const campaignsJobs = [  defineMktgJob({
    id: "campaigns.stale-record-review",
    category: "campaigns",
    task: "campaigns.stale-record-review",
    description:
      "Open campaigns records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
