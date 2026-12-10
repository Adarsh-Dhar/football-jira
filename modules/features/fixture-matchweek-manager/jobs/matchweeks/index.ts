import {
  DAY,
  defineFixtureJob,
} from "../job.types.ts";

export const matchweekJobs = [
  defineFixtureJob({
    id: "matchweeks.upcoming-matchweek",
    category: "matchweeks",
    task: "matchweeks.upcoming-matchweek",
    description:
      "Identify matchweeks starting within the next 7 days.",
    intervalMs: DAY,
  }),

  defineFixtureJob({
    id: "matchweeks.unclosed-matchweek",
    category: "matchweeks",
    task: "matchweeks.unclosed-matchweek",
    description:
      "Flag matchweeks past their end date still in planning/active.",
    intervalMs: DAY,
  }),
];
