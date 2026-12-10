import {
  DAY,
  defineFixtureJob,
  HOUR,
} from "../job.types.ts";

export const matchdaySquadJobs = [
  defineFixtureJob({
    id: "matchday-squads.pending-approval",
    category: "matchdaySquads",
    task: "matchday-squads.pending-approval",
    description:
      "Squad selections awaiting approval for upcoming fixtures.",
    intervalMs: HOUR,
  }),

  defineFixtureJob({
    id: "matchday-squads.unsubmitted-selection",
    category: "matchdaySquads",
    task: "matchday-squads.unsubmitted-selection",
    description:
      "Fixtures within 48 hours with no squad selection at all.",
    intervalMs: DAY,
  }),
];
