import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const feedbackJobs = [  defineNutrJob({
    id: "feedback.record-count",
    category: "feedback",
    task: "feedback.record-count",
    description:
      "Weekly row count for feedback (capacity review).",
    intervalMs: WEEK,
  }),
];
