import { DAY, defineEligJob } from "../job.types.ts";

export const appealJobs = [
  defineEligJob({
    id: "appeals.deadline-reminder",
    category: "appeals",
    task: "appeals.deadline-reminder",
    description:
      "Remind about open appeals whose deadline falls within 3 days.",
    intervalMs: DAY,
  }),

  defineEligJob({
    id: "appeals.overdue-review",
    category: "appeals",
    task: "appeals.overdue-review",
    description:
      "Review open appeals whose deadline has already passed.",
    intervalMs: DAY,
  }),
];
