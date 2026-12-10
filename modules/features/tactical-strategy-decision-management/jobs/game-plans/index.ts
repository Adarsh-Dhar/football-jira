import {
  DAY,
  defineTactJob,
  HOUR,
} from "../job.types.ts";

export const gamePlanJobs = [
  defineTactJob({
    id: "game-plans.upcoming-fixture-plan-review",
    category: "gamePlans",
    task: "game-plans.upcoming-fixture-plan-review",
    description:
      "Game plans for fixtures starting within the next 7 days.",
    intervalMs: DAY,
  }),

  defineTactJob({
    id: "game-plans.stale-draft-review",
    category: "gamePlans",
    task: "game-plans.stale-draft-review",
    description:
      "Draft game plans untouched for more than 14 days.",
    intervalMs: DAY,
  }),

  defineTactJob({
    id: "game-plans.unapproved-plan-review",
    category: "gamePlans",
    task: "game-plans.unapproved-plan-review",
    description:
      "Fixtures within 48 hours whose game plans are still draft.",
    intervalMs: HOUR,
  }),
];
