import { DAY, defineEligJob } from "../job.types.ts";

export const internalRestrictionJobs = [
  defineEligJob({
    id: "internal-restrictions.expiry-review",
    category: "internalRestrictions",
    task: "internal-restrictions.expiry-review",
    description:
      "Review approved internal restrictions ending within 7 days or already past their end date.",
    intervalMs: DAY,
  }),

  defineEligJob({
    id: "internal-restrictions.pending-approval-review",
    category: "internalRestrictions",
    task: "internal-restrictions.pending-approval-review",
    description:
      "Review internal restrictions pending approval for more than 48 hours.",
    intervalMs: DAY,
  }),
];
