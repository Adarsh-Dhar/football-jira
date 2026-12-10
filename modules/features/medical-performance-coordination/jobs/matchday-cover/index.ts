import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const matchdayCoverJobs = [
  defineMedpJob({
    id: "matchday-cover.unconfirmed-cover",
    category: "matchdayCover",
    task: "matchday-cover.unconfirmed-cover",
    description: "Matchday cover requests unconfirmed for over 24 hours.",
    intervalMs: HOUR,
  }),

  defineMedpJob({
    id: "matchday-cover.stale-cover-requests",
    category: "matchdayCover",
    task: "matchday-cover.stale-cover-requests",
    description: "Matchday cover requests open for over 7 days.",
    intervalMs: DAY,
  }),
];
