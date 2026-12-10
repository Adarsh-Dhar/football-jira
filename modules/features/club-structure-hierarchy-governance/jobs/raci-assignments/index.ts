import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const raciAssignmentsJobs = [  defineGovJob({
    id: "raci-assignments.record-count",
    category: "raciAssignments",
    task: "raci-assignments.record-count",
    description:
      "Weekly row count for raci-assignments (capacity review).",
    intervalMs: WEEK,
  }),
];
