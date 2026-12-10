import {
  defineDepartmentManagementJob,
  MINUTE,
} from "../job.types.ts";

export const departmentEventJobs = [
  defineDepartmentManagementJob({
    id: "events.outbox-dispatch",
    category: "events",
    task: "events.outbox-dispatch",
    description:
      "Drain the department event outbox and dispatch pending domain events.",
    intervalMs: MINUTE,
    runOnStart: true,
  }),
];
