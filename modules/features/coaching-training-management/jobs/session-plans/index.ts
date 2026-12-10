import {
  DAY,
  defineCoachJob,
  HOUR,
} from "../job.types.ts";

export const sessionPlanJobs = [
  defineCoachJob({
    id: "session-plans.pending-approval",
    category: "sessionPlans",
    task: "session-plans.pending-approval",
    description:
      "Draft session plans awaiting approval for upcoming sessions.",
    intervalMs: HOUR,
  }),

  defineCoachJob({
    id: "session-plans.draft-review",
    category: "sessionPlans",
    task: "session-plans.draft-review",
    description:
      "Draft session plans older than 7 days.",
    intervalMs: DAY,
  }),
];
