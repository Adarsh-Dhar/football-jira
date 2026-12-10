import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const offboardingTasksJobs = [  defineHrJob({
    id: "offboarding-tasks.stale-record-review",
    category: "offboardingTasks",
    task: "offboarding-tasks.stale-record-review",
    description:
      "Open offboarding-tasks records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
