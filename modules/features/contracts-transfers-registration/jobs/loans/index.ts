import {
  DAY,
  defineCtrJob,
} from "../job.types.ts";

export const loanJobs = [
  defineCtrJob({
    id: "loans.active-loan-review",
    category: "loans",
    task: "loans.active-loan-review",
    description:
      "Active loans and their end dates for recall planning.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "loans.ending-loan-review",
    category: "loans",
    task: "loans.ending-loan-review",
    description:
      "Active loans ending within the next 14 days.",
    intervalMs: DAY,
  }),
];
