import {
  DAY,
  defineSquadJob,
} from "../job.types.ts";

export const onboardingTaskJobs = [
  defineSquadJob({
    id: "onboarding-tasks.open-aging",
    category: "onboardingTasks",
    task: "onboarding-tasks.open-aging",
    description:
      "Open onboarding tasks older than 14 days need follow-up.",
    intervalMs: DAY,
  }),

  defineSquadJob({
    id: "onboarding-tasks.blocked-review",
    category: "onboardingTasks",
    task: "onboarding-tasks.blocked-review",
    description:
      "Blocked onboarding tasks need unblocking or escalation.",
    intervalMs: DAY,
  }),
];
