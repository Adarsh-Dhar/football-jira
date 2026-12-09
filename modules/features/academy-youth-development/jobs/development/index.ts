import {
  defineAcademyJob,
  DAY,
  WEEK,
} from "../job.types.ts";

export const developmentJobs = [
  defineAcademyJob({
    id: "development.development-review-reminder",
    category: "development",
    task: "development.development-review-reminder",
    description:
      "Remind coaches about upcoming individual player development reviews.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "development.overdue-development-goals",
    category: "development",
    task: "development.overdue-development-goals",
    description:
      "Identify development goals that have passed their target dates.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "development.development-plan-review",
    category: "development",
    task: "development.development-plan-review",
    description:
      "Identify player development plans requiring an update or review.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "development.player-progression-review",
    category: "development",
    task: "development.player-progression-review",
    description:
      "Identify players due for a formal progression assessment.",
    intervalMs: WEEK,
  }),

  defineAcademyJob({
    id: "development.assessment-due-reminder",
    category: "development",
    task: "development.assessment-due-reminder",
    description:
      "Remind relevant staff about upcoming player assessments.",
    intervalMs: DAY,
  }),
];
