import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const trainingRestrictionJobs = [
  defineInjuryJob({
    id: "training-restrictions.expiring-soon",
    category: "trainingRestrictions",
    task: "training-restrictions.expiring-soon",
    description:
      "Active training restrictions ending within the next 7 days.",
    intervalMs: DAY,
  }),

  defineInjuryJob({
    id: "training-restrictions.expired-active",
    category: "trainingRestrictions",
    task: "training-restrictions.expired-active",
    description:
      "Restrictions still 'active' past their effective_to date.",
    intervalMs: DAY,
  }),
];
