import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const recognitionsJobs = [  defineCultureJob({
    id: "recognitions.record-count",
    category: "recognitions",
    task: "recognitions.record-count",
    description:
      "Weekly row count for recognitions (capacity review).",
    intervalMs: WEEK,
  }),
];
