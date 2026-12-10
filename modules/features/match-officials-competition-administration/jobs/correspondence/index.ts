import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const correspondenceJobs = [  defineCompJob({
    id: "correspondence.record-count",
    category: "correspondence",
    task: "correspondence.record-count",
    description:
      "Weekly row count for correspondence (capacity review).",
    intervalMs: WEEK,
  }),
];
