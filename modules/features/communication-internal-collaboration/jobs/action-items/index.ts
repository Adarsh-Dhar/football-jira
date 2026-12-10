import {
  DAY,
  WEEK,
  defineCommsJob,
} from "../job.types.ts";
export const actionItemsJobs = [  defineCommsJob({
    id: "action-items.stale-record-review",
    category: "actionItems",
    task: "action-items.stale-record-review",
    description:
      "Open action-items records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
