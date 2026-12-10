import {
  DAY,
  defineSquadJob,
  HOUR,
} from "../job.types.ts";

export const selectionJobs = [
  defineSquadJob({
    id: "selections.pending-approval",
    category: "selections",
    task: "selections.pending-approval",
    description:
      "Proposed selections awaiting approval for more than 24 hours.",
    intervalMs: HOUR,
  }),

  defineSquadJob({
    id: "selections.stale-proposed",
    category: "selections",
    task: "selections.stale-proposed",
    description:
      "Proposed selections older than 7 days should be confirmed or rejected.",
    intervalMs: DAY,
  }),
];
