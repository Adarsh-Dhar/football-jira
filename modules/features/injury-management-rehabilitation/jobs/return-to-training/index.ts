import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const returnToTrainingJobs = [
  defineInjuryJob({
    id: "return-to-training.stalled-stage",
    category: "returnToTraining",
    task: "return-to-training.stalled-stage",
    description:
      "Return-to-training stages in progress for more than 14 days.",
    intervalMs: DAY,
  }),
];
