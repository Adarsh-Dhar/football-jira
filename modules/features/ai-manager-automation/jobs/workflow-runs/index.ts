import {
  DAY,
  WEEK,
  defineAutomJob,
} from "../job.types.ts";
export const workflowRunsJobs = [  defineAutomJob({
    id: "workflow-runs.stale-record-review",
    category: "workflowRuns",
    task: "workflow-runs.stale-record-review",
    description:
      "Open workflow-runs records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
