import {
  DAY,
  defineCtrJob,
} from "../job.types.ts";

export const obligationJobs = [
  defineCtrJob({
    id: "obligations.due-obligation-review",
    category: "obligations",
    task: "obligations.due-obligation-review",
    description:
      "Pending obligations due within the next 30 days.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "obligations.overdue-obligation-review",
    category: "obligations",
    task: "obligations.overdue-obligation-review",
    description:
      "Pending obligations past their due date.",
    intervalMs: DAY,
  }),
];
