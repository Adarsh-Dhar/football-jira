import {
  DAY,
  WEEK,
  defineDiscJob,
} from "../job.types.ts";
export const categoriesJobs = [  defineDiscJob({
    id: "categories.stale-record-review",
    category: "categories",
    task: "categories.stale-record-review",
    description:
      "Open categories records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
