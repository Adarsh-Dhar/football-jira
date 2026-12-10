import {
  DAY,
  WEEK,
  defineMediaJob,
} from "../job.types.ts";
export const statementsJobs = [  defineMediaJob({
    id: "statements.stale-record-review",
    category: "statements",
    task: "statements.stale-record-review",
    description:
      "Open statements records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
