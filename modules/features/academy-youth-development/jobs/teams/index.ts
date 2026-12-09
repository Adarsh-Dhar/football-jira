import {
  defineAcademyJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const teamJobs = [
  defineAcademyJob({
    id: "teams.age-group-transition",
    category: "teams",
    task: "teams.age-group-transition",
    description:
      "Identify players who may need an age-group transition review.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "teams.team-roster-reconciliation",
    category: "teams",
    task: "teams.team-roster-reconciliation",
    description:
      "Compare team rosters against player and registration records.",
    intervalMs: 6 * HOUR,
  }),

  defineAcademyJob({
    id: "teams.team-assignment-review",
    category: "teams",
    task: "teams.team-assignment-review",
    description:
      "Identify missing, outdated or conflicting player-team assignments.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "teams.season-rollover",
    category: "teams",
    task: "teams.season-rollover",
    description:
      "Prepare academy team and player records for the next season.",
    intervalMs: DAY,
  }),
];
