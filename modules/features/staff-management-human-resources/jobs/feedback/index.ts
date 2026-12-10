import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const feedbackJobs = [  defineHrJob({
    id: "feedback.record-count",
    category: "feedback",
    task: "feedback.record-count",
    description:
      "Weekly row count for feedback (capacity review).",
    intervalMs: WEEK,
  }),
];
