import {
  DAY,
  WEEK,
  defineAutomJob,
} from "../job.types.ts";
export const proposedActionsJobs = [  defineAutomJob({
    id: "proposed-actions.stale-record-review",
    category: "proposedActions",
    task: "proposed-actions.stale-record-review",
    description:
      "Open proposed-actions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
