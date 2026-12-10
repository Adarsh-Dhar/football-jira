import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const statementsJobs = [  definePprJob({
    id: "statements.stale-record-review",
    category: "statements",
    task: "statements.stale-record-review",
    description:
      "Open statements records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
