import { DAY, HOUR, defineEligJob } from "../job.types.ts";

export const suspensionJobs = [
  defineEligJob({
    id: "suspensions.expiry-scan",
    category: "suspensions",
    task: "suspensions.expiry-scan",
    description:
      "Mark active suspensions as served once enough fixtures are served, and emit suspension.served events.",
    intervalMs: HOUR,
  }),

  defineEligJob({
    id: "suspensions.stale-pending-review",
    category: "suspensions",
    task: "suspensions.stale-pending-review",
    description:
      "Review suspensions stuck in pending for more than 7 days.",
    intervalMs: DAY,
  }),
];
