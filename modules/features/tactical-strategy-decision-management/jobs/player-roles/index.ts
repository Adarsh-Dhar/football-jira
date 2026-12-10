import {
  DAY,
  defineTactJob,
} from "../job.types.ts";

export const playerRoleJobs = [
  defineTactJob({
    id: "player-roles.uncovered-plan-review",
    category: "playerRoles",
    task: "player-roles.uncovered-plan-review",
    description:
      "Approved game plans without any assigned player roles.",
    intervalMs: DAY,
  }),
];
