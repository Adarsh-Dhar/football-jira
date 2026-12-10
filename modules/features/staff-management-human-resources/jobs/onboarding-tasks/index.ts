import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const onboardingTasksJobs = [  defineHrJob({
    id: "onboarding-tasks.stale-record-review",
    category: "onboardingTasks",
    task: "onboarding-tasks.stale-record-review",
    description:
      "Open onboarding-tasks records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
