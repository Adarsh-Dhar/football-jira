import { changeEventJobs } from "./change-events/index.ts";
import { assessmentJobs } from "./assessments/index.ts";
import { ruleJobs } from "./rules/index.ts";
import { workflowJobs } from "./workflows/index.ts";
import { outboxJobs } from "./outbox/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const impactJobRegistry = [
  ...changeEventJobs,
  ...assessmentJobs,
  ...ruleJobs,
  ...workflowJobs,
  ...outboxJobs,
  ...maintenanceJobs,
] as const;

export type ImpactJob = (typeof impactJobRegistry)[number];

export type ImpactJobId = ImpactJob["id"];

export type ImpactJobTask = ImpactJob["task"];

export const IMPACT_JOB_COUNT =
  impactJobRegistry.length;

const jobIds = new Set<string>();

for (const job of impactJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate Impact job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (IMPACT_JOB_COUNT !== 9) {
  throw new Error(
    `Expected 9 Impact jobs, found ${IMPACT_JOB_COUNT}`,
  );
}

export function getImpactJobById(
  id: string,
): ImpactJob | undefined {
  return impactJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getImpactJobsByCategory(
  category: ImpactJob["category"],
): ImpactJob[] {
  return impactJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledImpactJobs(): ImpactJob[] {
  return impactJobRegistry.filter(
    (job) => job.enabled,
  );
}
