import {
  DAY,
  definePerfJob,
} from "../job.types.ts";

export const objectiveJobs = [
  definePerfJob({
    id: "objectives.review-due",
    category: "objectives",
    task: "objectives.review-due",
    description:
      "Identify active objectives due for review in the next 7 days.",
    intervalMs: DAY,
  }),

  definePerfJob({
    id: "objectives.overdue-review",
    category: "objectives",
    task: "objectives.overdue-review",
    description:
      "Flag active objectives whose review date has passed.",
    intervalMs: DAY,
  }),
];
