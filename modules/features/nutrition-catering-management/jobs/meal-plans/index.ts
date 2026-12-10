import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const mealPlansJobs = [  defineNutrJob({
    id: "meal-plans.stale-record-review",
    category: "mealPlans",
    task: "meal-plans.stale-record-review",
    description:
      "Open meal-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
