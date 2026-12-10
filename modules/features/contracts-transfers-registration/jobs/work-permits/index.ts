import {
  DAY,
  defineCtrJob,
} from "../job.types.ts";

export const workPermitJobs = [
  defineCtrJob({
    id: "work-permits.expiring-permit-review",
    category: "workPermits",
    task: "work-permits.expiring-permit-review",
    description:
      "Granted work permits expiring within 60 days.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "work-permits.pending-permit-review",
    category: "workPermits",
    task: "work-permits.pending-permit-review",
    description:
      "Work permit applications awaiting a decision for 14+ days.",
    intervalMs: DAY,
  }),
];
