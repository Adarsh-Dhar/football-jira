import {
  DAY,
  defineSquadJob,
} from "../job.types.ts";

export const squadJobs = [
  defineSquadJob({
    id: "squads.season-rollover-review",
    category: "squads",
    task: "squads.season-rollover-review",
    description:
      "Season/roster counts per squad for rollover planning.",
    intervalMs: DAY,
  }),

  defineSquadJob({
    id: "squads.archived-cleanup",
    category: "squads",
    task: "squads.archived-cleanup",
    description:
      "Archived squads with lingering active memberships need review.",
    intervalMs: DAY,
  }),
];
