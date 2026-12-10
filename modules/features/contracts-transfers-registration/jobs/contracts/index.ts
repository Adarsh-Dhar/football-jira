import {
  DAY,
  defineCtrJob,
} from "../job.types.ts";

export const contractJobs = [
  defineCtrJob({
    id: "contracts.expiring-contract-review",
    category: "contracts",
    task: "contracts.expiring-contract-review",
    description:
      "Approved/active contracts expiring within the next 60 days.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "contracts.stale-draft-review",
    category: "contracts",
    task: "contracts.stale-draft-review",
    description:
      "Draft contracts untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
