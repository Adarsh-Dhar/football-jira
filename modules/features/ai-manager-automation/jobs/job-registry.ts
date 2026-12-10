import { automationRulesJobs } from "./automation-rules/index.ts";
import { proposedActionsJobs } from "./proposed-actions/index.ts";
import { workflowRunsJobs } from "./workflow-runs/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const automJobRegistry = [
  ...automationRulesJobs,
  ...proposedActionsJobs,
  ...workflowRunsJobs,
  ...maintenanceJobs,
] as const;

export type AutomJob = (typeof automJobRegistry)[number];

export type AutomJobId = AutomJob["id"];

export type AutomJobTask = AutomJob["task"];

export const AUTOM_JOB_COUNT = automJobRegistry.length;

const jobIds = new Set<string>();

for (const job of automJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate autom job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getAutomJobById(
  id: string,
): AutomJob | undefined {
  return automJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getAutomJobsByCategory(
  category: AutomJob["category"],
): AutomJob[] {
  return automJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledAutomJobs(): AutomJob[] {
  return automJobRegistry.filter(
    (job) => job.enabled,
  );
}
