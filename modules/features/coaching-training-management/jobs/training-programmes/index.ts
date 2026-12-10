import {
  DAY,
  defineCoachJob,
} from "../job.types.ts";

export const trainingProgrammeJobs = [
  defineCoachJob({
    id: "training-programmes.ending-soon",
    category: "trainingProgrammes",
    task: "training-programmes.ending-soon",
    description:
      "Active training programmes ending within the next 14 days.",
    intervalMs: DAY,
  }),

  defineCoachJob({
    id: "training-programmes.stale-draft",
    category: "trainingProgrammes",
    task: "training-programmes.stale-draft",
    description:
      "Draft programmes whose end date already passed.",
    intervalMs: DAY,
  }),
];
