import {
  defineAcademyJob,
  DAY,
  HOUR,
  WEEK,
} from "../job.types.ts";

export const playerJobs = [
  defineAcademyJob({
    id: "players.player-status-sync",
    category: "players",
    task: "players.player-status-sync",
    description:
      "Synchronise player statuses with authorised external academy and registration systems.",
    intervalMs: 6 * HOUR,
  }),

  defineAcademyJob({
    id: "players.age-group-review",
    category: "players",
    task: "players.age-group-review",
    description:
      "Identify players approaching their age-group boundary.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "players.player-record-review",
    category: "players",
    task: "players.player-record-review",
    description:
      "Identify incomplete, outdated or missing player records.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "players.inactive-player-review",
    category: "players",
    task: "players.inactive-player-review",
    description:
      "Identify inactive player records requiring administrative review.",
    intervalMs: WEEK,
  }),

  defineAcademyJob({
    id: "players.player-history-archive",
    category: "players",
    task: "players.player-history-archive",
    description:
      "Archive eligible historical player records according to retention rules.",
    intervalMs: 30 * DAY,
  }),
];
