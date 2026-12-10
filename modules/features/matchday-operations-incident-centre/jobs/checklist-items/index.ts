import {
  DAY,
  WEEK,
  defineMdayJob,
} from "../job.types.ts";
export const checklistItemsJobs = [  defineMdayJob({
    id: "checklist-items.stale-record-review",
    category: "checklistItems",
    task: "checklist-items.stale-record-review",
    description:
      "Open checklist-items records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
