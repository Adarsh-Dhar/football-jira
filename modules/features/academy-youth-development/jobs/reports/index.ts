import {
  defineAcademyJob,
  DAY,
  MINUTE,
} from "../job.types.ts";

export const reportJobs = [
  defineAcademyJob({
    id: "reports.academy-report-generation",
    category: "reports",
    task: "reports.academy-report-generation",
    description:
      "Generate academy-wide operational and development reports.",
    intervalMs: DAY,
    timeoutMs: 10 * MINUTE,
  }),

  defineAcademyJob({
    id: "reports.scheduled-report-delivery",
    category: "reports",
    task: "reports.scheduled-report-delivery",
    description:
      "Find due report deliveries and send them to authorised recipients.",
    intervalMs: 5 * MINUTE,
  }),

  defineAcademyJob({
    id: "reports.player-report-generation",
    category: "reports",
    task: "reports.player-report-generation",
    description:
      "Generate individual player development and assessment reports.",
    intervalMs: DAY,
    timeoutMs: 10 * MINUTE,
  }),

  defineAcademyJob({
    id: "reports.team-report-generation",
    category: "reports",
    task: "reports.team-report-generation",
    description:
      "Generate academy team attendance, development and operational reports.",
    intervalMs: DAY,
    timeoutMs: 10 * MINUTE,
  }),
];
