import {
  defineDepartmentManagementJob,
  DAY,
} from "../job.types.ts";

export const responsibilityJobs = [
  defineDepartmentManagementJob({
    id: "responsibilities.orphaned-review",
    category: "responsibilities",
    task: "responsibilities.orphaned-review",
    description:
      "Find responsibilities whose department is missing or archived.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "responsibilities.coverage-review",
    category: "responsibilities",
    task: "responsibilities.coverage-review",
    description:
      "Identify active departments with no recorded responsibilities.",
    intervalMs: DAY,
  }),
];
