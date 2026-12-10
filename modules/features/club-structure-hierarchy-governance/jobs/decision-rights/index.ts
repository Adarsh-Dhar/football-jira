import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const decisionRightsJobs = [  defineGovJob({
    id: "decision-rights.record-count",
    category: "decisionRights",
    task: "decision-rights.record-count",
    description:
      "Weekly row count for decision-rights (capacity review).",
    intervalMs: WEEK,
  }),
];
