import { DAY, defineEligJob } from "../job.types.ts";

export const cardEventJobs = [
  defineEligJob({
    id: "card-events.threshold-review",
    category: "cardEvents",
    task: "card-events.threshold-review",
    description:
      "Flag players nearing their competition's yellow-card threshold.",
    intervalMs: DAY,
  }),
];
