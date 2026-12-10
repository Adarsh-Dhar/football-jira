import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const roleAssignmentsJobs = [  defineGovJob({
    id: "role-assignments.stale-record-review",
    category: "roleAssignments",
    task: "role-assignments.stale-record-review",
    description:
      "Open role-assignments records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
