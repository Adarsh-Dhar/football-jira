import {
  defineDepartmentManagementJob,
  DAY,
} from "../job.types.ts";

export const crossDepartmentRequestJobs = [
  defineDepartmentManagementJob({
    id: "cross-department-requests.overdue-review",
    category: "cross-department-requests",
    task: "cross-department-requests.overdue-review",
    description:
      "List open or accepted requests past their due date.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "cross-department-requests.stale-open-review",
    category: "cross-department-requests",
    task: "cross-department-requests.stale-open-review",
    description:
      "Identify requests still open after 14 days.",
    intervalMs: DAY,
  }),

  defineDepartmentManagementJob({
    id: "cross-department-requests.accepted-stale-review",
    category: "cross-department-requests",
    task: "cross-department-requests.accepted-stale-review",
    description:
      "Identify accepted requests not completed after 30 days.",
    intervalMs: DAY,
  }),
];
