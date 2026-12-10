import {
  WEEK,
  defineCtrJob,
} from "../job.types.ts";

export const agentJobs = [
  defineCtrJob({
    id: "agents.inactive-agent-review",
    category: "agents",
    task: "agents.inactive-agent-review",
    description:
      "Inactive agents in the directory for periodic review.",
    intervalMs: WEEK,
  }),
];
