import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const dietaryRequirementsJobs = [  defineNutrJob({
    id: "dietary-requirements.record-count",
    category: "dietaryRequirements",
    task: "dietary-requirements.record-count",
    description:
      "Weekly row count for dietary-requirements (capacity review).",
    intervalMs: WEEK,
  }),
];
