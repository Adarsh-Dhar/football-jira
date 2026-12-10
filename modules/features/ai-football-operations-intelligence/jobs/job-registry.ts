import { agentsJobs } from "./agents/index.ts";
import { briefingsJobs } from "./briefings/index.ts";
import { queriesJobs } from "./queries/index.ts";
import { suggestionsJobs } from "./suggestions/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const aiopsJobRegistry = [
  ...agentsJobs,
  ...briefingsJobs,
  ...queriesJobs,
  ...suggestionsJobs,
  ...maintenanceJobs,
] as const;

export type AiopsJob = (typeof aiopsJobRegistry)[number];

export type AiopsJobId = AiopsJob["id"];

export type AiopsJobTask = AiopsJob["task"];

export const AIOPS_JOB_COUNT = aiopsJobRegistry.length;

const jobIds = new Set<string>();

for (const job of aiopsJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate aiops job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getAiopsJobById(
  id: string,
): AiopsJob | undefined {
  return aiopsJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getAiopsJobsByCategory(
  category: AiopsJob["category"],
): AiopsJob[] {
  return aiopsJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledAiopsJobs(): AiopsJob[] {
  return aiopsJobRegistry.filter(
    (job) => job.enabled,
  );
}
