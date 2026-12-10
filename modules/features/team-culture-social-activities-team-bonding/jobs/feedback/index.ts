import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const feedbackJobs = [  defineCultureJob({
    id: "feedback.record-count",
    category: "feedback",
    task: "feedback.record-count",
    description:
      "Weekly row count for feedback (capacity review).",
    intervalMs: WEEK,
  }),
];
