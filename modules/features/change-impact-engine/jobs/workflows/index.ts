import { defineImpactJob, HOUR } from "../job.types.ts";

export const workflowJobs = [
  defineImpactJob({
    id: "workflows.stuck-runs",
    category: "workflows",
    task: "workflows.stuck-runs",
    description:
      "Identify workflow runs stuck in the running state.",
    intervalMs: HOUR,
  }),
  defineImpactJob({
    id: "workflows.draft-templates",
    category: "workflows",
    task: "workflows.draft-templates",
    description:
      "Review draft workflow templates awaiting activation.",
    intervalMs: 6 * HOUR,
  }),
];
