import {
  DAY,
  WEEK,
  defineKitJob,
} from "../job.types.ts";
export const stockLevelsJobs = [  defineKitJob({
    id: "stock-levels.record-count",
    category: "stockLevels",
    task: "stock-levels.record-count",
    description:
      "Weekly row count for stock-levels (capacity review).",
    intervalMs: WEEK,
  }),
];
