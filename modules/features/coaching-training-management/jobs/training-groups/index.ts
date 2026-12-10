import {
  DAY,
  defineCoachJob,
} from "../job.types.ts";

export const trainingGroupJobs = [
  defineCoachJob({
    id: "training-groups.unassigned-coach",
    category: "trainingGroups",
    task: "training-groups.unassigned-coach",
    description:
      "Active training groups without an assigned coach.",
    intervalMs: DAY,
  }),
];
