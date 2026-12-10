import {
  WEEK,
  defineInjuryJob,
} from "../job.types.ts";

export const staffAssignmentJobs = [
  defineInjuryJob({
    id: "staff-assignments.long-running",
    category: "staffAssignments",
    task: "staff-assignments.long-running",
    description:
      "Staff assignments still 'assigned' after 90 days.",
    intervalMs: WEEK,
  }),
];
