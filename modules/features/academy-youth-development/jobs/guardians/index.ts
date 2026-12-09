import {
  defineAcademyJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const guardianJobs = [
  defineAcademyJob({
    id: "guardians.guardian-consent-reminder",
    category: "guardians",
    task: "guardians.guardian-consent-reminder",
    description:
      "Send reminders for outstanding guardian consent requests.",
    intervalMs: 6 * HOUR,
  }),

  defineAcademyJob({
    id: "guardians.consent-expiry-check",
    category: "guardians",
    task: "guardians.consent-expiry-check",
    description:
      "Identify expired, withdrawn or otherwise invalid consent records.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "guardians.pending-guardian-verification",
    category: "guardians",
    task: "guardians.pending-guardian-verification",
    description:
      "Identify guardian accounts with incomplete required verification.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "guardians.guardian-contact-review",
    category: "guardians",
    task: "guardians.guardian-contact-review",
    description:
      "Identify guardian contact information due for review.",
    intervalMs: 30 * DAY,
  }),
];
