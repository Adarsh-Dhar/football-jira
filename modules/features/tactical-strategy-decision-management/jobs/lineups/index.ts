import {
  DAY,
  defineTactJob,
  HOUR,
} from "../job.types.ts";

export const lineupJobs = [
  defineTactJob({
    id: "lineups.unconfirmed-lineup-review",
    category: "lineups",
    task: "lineups.unconfirmed-lineup-review",
    description:
      "Draft lineups on game plans for fixtures within 48 hours.",
    intervalMs: HOUR,
  }),

  defineTactJob({
    id: "lineups.missing-lineup-review",
    category: "lineups",
    task: "lineups.missing-lineup-review",
    description:
      "Upcoming fixtures with approved game plans but no lineup at all.",
    intervalMs: DAY,
  }),
];
