import {
  DAY,
  WEEK,
  defineCommsJob,
} from "../job.types.ts";
export const acknowledgementsJobs = [  defineCommsJob({
    id: "acknowledgements.stale-record-review",
    category: "acknowledgements",
    task: "acknowledgements.stale-record-review",
    description:
      "Open acknowledgements records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
