import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const expenditureJobs = [  defineCeventJob({
    id: "expenditure.record-count",
    category: "expenditure",
    task: "expenditure.record-count",
    description:
      "Weekly row count for expenditure (capacity review).",
    intervalMs: WEEK,
  }),
];
