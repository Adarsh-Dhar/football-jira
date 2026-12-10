import {
  DAY,
  defineFixtureJob,
  HOUR,
} from "../job.types.ts";

export const kickoffChangeJobs = [
  defineFixtureJob({
    id: "kickoff-changes.pending-review",
    category: "kickoffChanges",
    task: "kickoff-changes.pending-review",
    description:
      "Kickoff change proposals awaiting confirmation.",
    intervalMs: HOUR,
  }),

  defineFixtureJob({
    id: "kickoff-changes.stale-proposal",
    category: "kickoffChanges",
    task: "kickoff-changes.stale-proposal",
    description:
      "Proposed kickoff changes older than 72 hours.",
    intervalMs: DAY,
  }),
];
