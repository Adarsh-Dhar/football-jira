import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const screeningScheduleJobs = [
  defineMedpJob({
    id: "screening-schedules.upcoming-screening",
    category: "screeningSchedules",
    task: "screening-schedules.upcoming-screening",
    description: "Screening sessions planned within the next 14 days.",
    intervalMs: DAY,
  }),

  defineMedpJob({
    id: "screening-schedules.unclosed-screening",
    category: "screeningSchedules",
    task: "screening-schedules.unclosed-screening",
    description: "Screening schedules past their date still 'planned'.",
    intervalMs: DAY,
  }),
];
