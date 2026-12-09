import {
  defineAcademyJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const contractJobs = [
  defineAcademyJob({
    id: "contracts.contract-expiry-reminder",
    category: "contracts",
    task: "contracts.contract-expiry-reminder",
    description:
      "Notify authorised personnel about agreements approaching expiry.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "contracts.contract-renewal-reminder",
    category: "contracts",
    task: "contracts.contract-renewal-reminder",
    description:
      "Trigger administrative reminders for upcoming contract renewals.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "contracts.pending-signature-reminder",
    category: "contracts",
    task: "contracts.pending-signature-reminder",
    description:
      "Follow up on agreements awaiting electronic signatures.",
    intervalMs: 6 * HOUR,
  }),

  defineAcademyJob({
    id: "contracts.contract-status-reconciliation",
    category: "contracts",
    task: "contracts.contract-status-reconciliation",
    description:
      "Reconcile internal contract statuses with the electronic signature provider.",
    intervalMs: 6 * HOUR,
  }),
];
