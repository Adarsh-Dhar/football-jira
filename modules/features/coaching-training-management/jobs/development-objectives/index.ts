import {
  DAY,
  defineCoachJob,
} from "../job.types.ts";

export const developmentObjectiveJobs = [
  defineCoachJob({
    id: "development-objectives.review-due",
    category: "developmentObjectives",
    task: "development-objectives.review-due",
    description:
      "Active development objectives with a review date due or past.",
    intervalMs: DAY,
  }),
];
