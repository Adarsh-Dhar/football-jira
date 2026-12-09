import {
  defineAcademyJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const registrationJobs = [
  defineAcademyJob({
    id: "registrations.registration-expiry-check",
    category: "registrations",
    task: "registrations.registration-expiry-check",
    description:
      "Identify registrations approaching expiry.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "registrations.registration-renewal-reminder",
    category: "registrations",
    task: "registrations.registration-renewal-reminder",
    description:
      "Send player registration renewal reminders.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "registrations.incomplete-registration-reminder",
    category: "registrations",
    task: "registrations.incomplete-registration-reminder",
    description:
      "Remind guardians and administrators about incomplete registration applications.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "registrations.external-registration-sync",
    category: "registrations",
    task: "registrations.external-registration-sync",
    description:
      "Synchronise registration information with authorised external systems.",
    intervalMs: 6 * HOUR,
  }),

  defineAcademyJob({
    id: "registrations.registration-reconciliation",
    category: "registrations",
    task: "registrations.registration-reconciliation",
    description:
      "Identify differences between internal and official registration records.",
    intervalMs: 12 * HOUR,
  }),
];
