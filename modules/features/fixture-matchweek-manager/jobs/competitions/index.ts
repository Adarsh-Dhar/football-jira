import {
  DAY,
  defineFixtureJob,
  WEEK,
} from "../job.types.ts";

export const competitionJobs = [
  defineFixtureJob({
    id: "competitions.calendar-review",
    category: "competitions",
    task: "competitions.calendar-review",
    description:
      "Weekly review of active competitions and fixture coverage.",
    intervalMs: WEEK,
  }),

  defineFixtureJob({
    id: "competitions.season-rollover-review",
    category: "competitions",
    task: "competitions.season-rollover-review",
    description:
      "Flag completed competitions awaiting archival review.",
    intervalMs: DAY,
  }),
];
