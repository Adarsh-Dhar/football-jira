import {
  defineDepartmentManagementJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const departmentJobs = [
  defineDepartmentManagementJob({
    id: "departments.hierarchy-review",
    category: "departments",
    task: "departments.hierarchy-review",
    description:
      "Find active departments whose parent is missing or archived.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "departments.head-vacancy-review",
    category: "departments",
    task: "departments.head-vacancy-review",
    description:
      "Identify active departments without an assigned head.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "departments.code-duplicate-review",
    category: "departments",
    task: "departments.code-duplicate-review",
    description:
      "Detect duplicate department codes within a club.",
    intervalMs: 6 * HOUR,
  }),

  defineDepartmentManagementJob({
    id: "departments.archived-children-review",
    category: "departments",
    task: "departments.archived-children-review",
    description:
      "Find archived departments that still have active children.",
    intervalMs: DAY,
  }),
];
