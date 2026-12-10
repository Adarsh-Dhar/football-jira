import {
  DAY,
  WEEK,
  defineMktgJob,
} from "../job.types.ts";
export const contentItemsJobs = [  defineMktgJob({
    id: "content-items.stale-record-review",
    category: "contentItems",
    task: "content-items.stale-record-review",
    description:
      "Open content-items records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
