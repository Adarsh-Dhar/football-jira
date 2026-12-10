import {
  defineDepartmentManagementJob,
  DAY,
} from "../job.types.ts";

export const objectiveJobs = [
  defineDepartmentManagementJob({
    id: "objectives.overdue-review",
    category: "objectives",
    task: "objectives.overdue-review",
    description:
      "List open or in-progress objectives past their due date.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "objectives.due-soon-review",
    category: "objectives",
    task: "objectives.due-soon-review",
    description:
      "List unfinished objectives due within the next 7 days.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "objectives.stale-review",
    category: "objectives",
    task: "objectives.stale-review",
    description:
      "Identify objectives still open after 90 days.",
    intervalMs: DAY,
  }),
];
