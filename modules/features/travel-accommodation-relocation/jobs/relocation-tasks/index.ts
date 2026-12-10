import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const relocationTasksJobs = [  defineAccomJob({
    id: "relocation-tasks.stale-record-review",
    category: "relocationTasks",
    task: "relocation-tasks.stale-record-review",
    description:
      "Open relocation-tasks records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
