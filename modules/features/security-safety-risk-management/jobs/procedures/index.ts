import {
  DAY,
  WEEK,
  defineSecJob,
} from "../job.types.ts";
export const proceduresJobs = [  defineSecJob({
    id: "procedures.stale-record-review",
    category: "procedures",
    task: "procedures.stale-record-review",
    description:
      "Open procedures records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
