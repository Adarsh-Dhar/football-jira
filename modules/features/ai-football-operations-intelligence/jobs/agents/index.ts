import {
  DAY,
  WEEK,
  defineAiopsJob,
} from "../job.types.ts";
export const agentsJobs = [  defineAiopsJob({
    id: "agents.stale-record-review",
    category: "agents",
    task: "agents.stale-record-review",
    description:
      "Open agents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
