import { eventTypeJobs } from "./event-types/index.ts";
import { dependencyRuleJobs } from "./dependency-rules/index.ts";
import { dependencyJobs } from "./dependencies/index.ts";
import { occurrenceJobs } from "./occurrences/index.ts";
import { integrationJobs } from "./integrations/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const dependencyEngineJobRegistry = [
  ...eventTypeJobs,
  ...dependencyRuleJobs,
  ...dependencyJobs,
  ...occurrenceJobs,
  ...integrationJobs,
  ...maintenanceJobs,
] as const;

export type DependencyEngineJob =
  (typeof dependencyEngineJobRegistry)[number];

export type DependencyEngineJobId = DependencyEngineJob["id"];

export type DependencyEngineJobTask = DependencyEngineJob["task"];

export const DEPENDENCY_ENGINE_JOB_COUNT =
  dependencyEngineJobRegistry.length;

const jobIds = new Set<string>();

for (const job of dependencyEngineJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate dependency-engine job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getDependencyEngineJobById(
  id: string,
): DependencyEngineJob | undefined {
  return dependencyEngineJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getDependencyEngineJobsByCategory(
  category: DependencyEngineJob["category"],
): DependencyEngineJob[] {
  return dependencyEngineJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledDependencyEngineJobs(): DependencyEngineJob[] {
  return dependencyEngineJobRegistry.filter(
    (job) => job.enabled,
  );
}
