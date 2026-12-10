import {
  DAY,
  WEEK,
  defineInjuryJob,
} from "../job.types.ts";

export const injuryJobs = [
  defineInjuryJob({
    id: "injuries.open-injury-review",
    category: "injuries",
    task: "injuries.open-injury-review",
    description:
      "Injuries still open (not recovered) with no update in 30 days.",
    intervalMs: WEEK,
  }),

  defineInjuryJob({
    id: "injuries.reinjury-watch",
    category: "injuries",
    task: "injuries.reinjury-watch",
    description:
      "Players with two or more injuries recorded in the last 12 months.",
    intervalMs: DAY,
  }),
];
