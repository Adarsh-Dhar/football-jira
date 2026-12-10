import {
  DAY,
  defineSquadJob,
} from "../job.types.ts";

export const playerJobs = [
  defineSquadJob({
    id: "players.inactive-review",
    category: "players",
    task: "players.inactive-review",
    description:
      "Flag players inactive for more than 90 days for status review.",
    intervalMs: DAY,
  }),

  defineSquadJob({
    id: "players.departed-number-review",
    category: "players",
    task: "players.departed-number-review",
    description:
      "Departed players still holding a squad number need cleanup.",
    intervalMs: DAY,
  }),
];
