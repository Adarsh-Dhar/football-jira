import {
  DAY,
  defineCtrJob,
} from "../job.types.ts";

export const renewalJobs = [
  defineCtrJob({
    id: "renewals.due-renewal-review",
    category: "renewals",
    task: "renewals.due-renewal-review",
    description:
      "Open renewals due within the next 30 days.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "renewals.overdue-renewal-review",
    category: "renewals",
    task: "renewals.overdue-renewal-review",
    description:
      "Open renewals whose due date has passed.",
    intervalMs: DAY,
  }),
];
