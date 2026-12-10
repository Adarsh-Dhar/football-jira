import { defineImpactJob, DAY, HOUR } from "../job.types.ts";

export const assessmentJobs = [
  defineImpactJob({
    id: "assessments.overdue-action-plans",
    category: "assessments",
    task: "assessments.overdue-action-plans",
    description:
      "Identify open action plans past their due date.",
    intervalMs: HOUR,
  }),
  defineImpactJob({
    id: "assessments.draft-review",
    category: "assessments",
    task: "assessments.draft-review",
    description:
      "Identify draft assessments awaiting completion.",
    intervalMs: DAY,
  }),
];
