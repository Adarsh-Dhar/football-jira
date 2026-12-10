import {
  DAY,
  defineSquadJob,
  HOUR,
} from "../job.types.ts";

export const membershipJobs = [
  defineSquadJob({
    id: "memberships.empty-squads",
    category: "memberships",
    task: "memberships.empty-squads",
    description:
      "Active squads with zero active members need attention.",
    intervalMs: DAY,
  }),

  defineSquadJob({
    id: "memberships.multi-squad-review",
    category: "memberships",
    task: "memberships.multi-squad-review",
    description:
      "Players holding active memberships in multiple squads.",
    intervalMs: HOUR,
  }),
];
