import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const orgChangesJobs = [  defineGovJob({
    id: "org-changes.record-count",
    category: "orgChanges",
    task: "org-changes.record-count",
    description:
      "Weekly row count for org-changes (capacity review).",
    intervalMs: WEEK,
  }),
];
