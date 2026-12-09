import {
  defineAcademyJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const fixtureJobs = [
  defineAcademyJob({
    id: "fixtures.upcoming-fixture-reminder",
    category: "fixtures",
    task: "fixtures.upcoming-fixture-reminder",
    description:
      "Identify fixtures scheduled in the next 48 hours.",
    intervalMs: HOUR,
  }),

  defineAcademyJob({
    id: "fixtures.stale-fixture-review",
    category: "fixtures",
    task: "fixtures.stale-fixture-review",
    description:
      "Flag fixtures whose scheduled time passed without a result.",
    intervalMs: DAY,
  }),
];
