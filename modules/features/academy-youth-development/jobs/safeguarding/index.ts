import {
  defineAcademyJob,
  MINUTE,
} from "../job.types.ts";

export const safeguardingJobs = [
  defineAcademyJob({
    id: "safeguarding.safeguarding-review-reminder",
    category: "safeguarding",
    task: "safeguarding.safeguarding-review-reminder",
    description:
      "Remind authorised safeguarding officers about scheduled case reviews.",
    intervalMs: 15 * MINUTE,
    timeoutMs: 60_000,
  }),

  defineAcademyJob({
    id: "safeguarding.safeguarding-escalation",
    category: "safeguarding",
    task: "safeguarding.safeguarding-escalation",
    description:
      "Alert designated safeguarding personnel about cases requiring escalation under club procedures.",
    intervalMs: 5 * MINUTE,
    timeoutMs: 60_000,
  }),

  defineAcademyJob({
    id: "safeguarding.safeguarding-deadline-monitor",
    category: "safeguarding",
    task: "safeguarding.safeguarding-deadline-monitor",
    description:
      "Monitor safeguarding deadlines and identify approaching or missed deadlines.",
    intervalMs: 5 * MINUTE,
    timeoutMs: 60_000,
  }),
];
