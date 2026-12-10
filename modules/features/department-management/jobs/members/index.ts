import {
  defineDepartmentManagementJob,
  DAY,
  HOUR,
  WEEK,
} from "../job.types.ts";

export const memberJobs = [
  defineDepartmentManagementJob({
    id: "members.orphaned-membership-review",
    category: "members",
    task: "members.orphaned-membership-review",
    description:
      "Find active memberships pointing at missing or archived departments.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "members.duplicate-membership-review",
    category: "members",
    task: "members.duplicate-membership-review",
    description:
      "Detect duplicate active memberships for the same person and department.",
    intervalMs: 6 * HOUR,
  }),

  defineDepartmentManagementJob({
    id: "members.missing-role-review",
    category: "members",
    task: "members.missing-role-review",
    description:
      "Identify active members without a role title.",
    intervalMs: WEEK,
  }),
];
