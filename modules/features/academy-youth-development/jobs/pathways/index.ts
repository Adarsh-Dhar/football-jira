import {
  defineAcademyJob,
  DAY,
} from "../job.types.ts";

export const pathwayJobs = [
  defineAcademyJob({
    id: "pathways.progression-eligibility-check",
    category: "pathways",
    task: "pathways.progression-eligibility-check",
    description:
      "Identify players meeting configured criteria for progression review.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "pathways.transition-review-reminder",
    category: "pathways",
    task: "pathways.transition-review-reminder",
    description:
      "Remind authorised staff about pending player transition decisions.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "pathways.pathway-milestone-review",
    category: "pathways",
    task: "pathways.pathway-milestone-review",
    description:
      "Identify players who have reached scheduled development milestones.",
    intervalMs: DAY,
  }),
];
