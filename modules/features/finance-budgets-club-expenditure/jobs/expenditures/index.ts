import {
  DAY,
  WEEK,
  defineFinJob,
} from "../job.types.ts";
export const expendituresJobs = [  defineFinJob({
    id: "expenditures.record-count",
    category: "expenditures",
    task: "expenditures.record-count",
    description:
      "Weekly row count for expenditures (capacity review).",
    intervalMs: WEEK,
  }),
];
