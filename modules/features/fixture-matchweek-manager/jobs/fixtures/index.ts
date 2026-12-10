import {
  DAY,
  defineFixtureJob,
  HOUR,
} from "../job.types.ts";

export const fixtureJobs = [
  defineFixtureJob({
    id: "fixtures.upcoming-fixture-reminder",
    category: "fixtures",
    task: "fixtures.upcoming-fixture-reminder",
    description:
      "Identify fixtures scheduled in the next 48 hours.",
    intervalMs: HOUR,
  }),

  defineFixtureJob({
    id: "fixtures.stale-fixture-review",
    category: "fixtures",
    task: "fixtures.stale-fixture-review",
    description:
      "Flag fixtures whose scheduled time passed without a result.",
    intervalMs: DAY,
  }),

  defineFixtureJob({
    id: "fixtures.postponed-fixture-review",
    category: "fixtures",
    task: "fixtures.postponed-fixture-review",
    description:
      "Review fixtures postponed for more than 7 days.",
    intervalMs: DAY,
  }),
];
