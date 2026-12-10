import {
  DAY,
  defineCoachJob,
  HOUR,
} from "../job.types.ts";

export const coachAssignmentJobs = [
  defineCoachJob({
    id: "coach-assignments.pending-confirmation",
    category: "coachAssignments",
    task: "coach-assignments.pending-confirmation",
    description:
      "Coach assignments still awaiting confirmation.",
    intervalMs: HOUR,
  }),

  defineCoachJob({
    id: "coach-assignments.unconfirmed-review",
    category: "coachAssignments",
    task: "coach-assignments.unconfirmed-review",
    description:
      "Assignments unconfirmed for sessions starting within 48 hours.",
    intervalMs: DAY,
  }),
];
