import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const assessmentJobs = [
  defineInjuryJob({
    id: "assessments.upcoming-assessment",
    category: "assessments",
    task: "assessments.upcoming-assessment",
    description:
      "Assessments scheduled within the next 48 hours.",
    intervalMs: DAY,
  }),

  defineInjuryJob({
    id: "assessments.stale-assessment",
    category: "assessments",
    task: "assessments.stale-assessment",
    description:
      "Assessments still 'scheduled' whose scheduled_at has passed.",
    intervalMs: DAY,
  }),
];
