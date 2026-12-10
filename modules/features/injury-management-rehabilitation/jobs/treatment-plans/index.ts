import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const treatmentPlanJobs = [
  defineInjuryJob({
    id: "treatment-plans.draft-review",
    category: "treatmentPlans",
    task: "treatment-plans.draft-review",
    description:
      "Treatment plans still in draft older than 14 days.",
    intervalMs: DAY,
  }),
];
