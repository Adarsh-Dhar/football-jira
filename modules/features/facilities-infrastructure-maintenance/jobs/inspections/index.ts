import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const inspectionsJobs = [  defineFacJob({
    id: "inspections.stale-record-review",
    category: "inspections",
    task: "inspections.stale-record-review",
    description:
      "Open inspections records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
