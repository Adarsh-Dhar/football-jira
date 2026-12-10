import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const agentCommunicationsJobs = [  defineRelJob({
    id: "agent-communications.record-count",
    category: "agentCommunications",
    task: "agent-communications.record-count",
    description:
      "Weekly row count for agent-communications (capacity review).",
    intervalMs: WEEK,
  }),
];
