import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const matchdayCateringJobs = [  defineNutrJob({
    id: "matchday-catering.stale-record-review",
    category: "matchdayCatering",
    task: "matchday-catering.stale-record-review",
    description:
      "Open matchday-catering records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
