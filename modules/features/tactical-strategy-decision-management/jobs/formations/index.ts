import {
  DAY,
  defineTactJob,
} from "../job.types.ts";

export const formationJobs = [
  defineTactJob({
    id: "formations.retired-formation-review",
    category: "formations",
    task: "formations.retired-formation-review",
    description:
      "Retired formations still referenced by recent game plans.",
    intervalMs: DAY,
  }),
];
