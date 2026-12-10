import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const coordinationTaskJobs = [
  defineMedpJob({
    id: "coordination-tasks.due-soon",
    category: "coordinationTasks",
    task: "coordination-tasks.due-soon",
    description: "Coordination tasks due within 48 hours.",
    intervalMs: HOUR,
  }),

  defineMedpJob({
    id: "coordination-tasks.overdue-tasks",
    category: "coordinationTasks",
    task: "coordination-tasks.overdue-tasks",
    description: "Open coordination tasks past their due date.",
    intervalMs: DAY,
  }),
];
