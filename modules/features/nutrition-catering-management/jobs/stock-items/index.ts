import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const stockItemsJobs = [  defineNutrJob({
    id: "stock-items.record-count",
    category: "stockItems",
    task: "stock-items.record-count",
    description:
      "Weekly row count for stock-items (capacity review).",
    intervalMs: WEEK,
  }),
];
