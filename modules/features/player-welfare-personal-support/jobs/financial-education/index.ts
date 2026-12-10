import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const financialEducationJobs = [  defineWelfJob({
    id: "financial-education.record-count",
    category: "financialEducation",
    task: "financial-education.record-count",
    description:
      "Weekly row count for financial-education (capacity review).",
    intervalMs: WEEK,
  }),
];
