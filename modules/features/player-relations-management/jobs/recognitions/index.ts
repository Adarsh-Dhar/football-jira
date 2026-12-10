import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const recognitionsJobs = [  defineRelJob({
    id: "recognitions.record-count",
    category: "recognitions",
    task: "recognitions.record-count",
    description:
      "Weekly row count for recognitions (capacity review).",
    intervalMs: WEEK,
  }),
];
