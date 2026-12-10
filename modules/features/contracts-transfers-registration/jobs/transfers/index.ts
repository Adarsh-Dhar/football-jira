import {
  DAY,
  defineCtrJob,
} from "../job.types.ts";

export const transferJobs = [
  defineCtrJob({
    id: "transfers.stale-negotiation-review",
    category: "transfers",
    task: "transfers.stale-negotiation-review",
    description:
      "Transfers stuck in negotiation for more than 21 days.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "transfers.approved-not-completed-review",
    category: "transfers",
    task: "transfers.approved-not-completed-review",
    description:
      "Approved transfers not completed within 7 days.",
    intervalMs: DAY,
  }),
];
