import {
  DAY,
  WEEK,
  defineSecJob,
} from "../job.types.ts";
export const accessPassesJobs = [  defineSecJob({
    id: "access-passes.stale-record-review",
    category: "accessPasses",
    task: "access-passes.stale-record-review",
    description:
      "Open access-passes records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
