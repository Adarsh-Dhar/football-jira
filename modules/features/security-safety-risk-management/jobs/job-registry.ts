import { accessPassesJobs } from "./access-passes/index.ts";
import { incidentsJobs } from "./incidents/index.ts";
import { inspectionsJobs } from "./inspections/index.ts";
import { proceduresJobs } from "./procedures/index.ts";
import { risksJobs } from "./risks/index.ts";
import { securityPlansJobs } from "./security-plans/index.ts";
import { visitorsJobs } from "./visitors/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const secJobRegistry = [
  ...accessPassesJobs,
  ...incidentsJobs,
  ...inspectionsJobs,
  ...proceduresJobs,
  ...risksJobs,
  ...securityPlansJobs,
  ...visitorsJobs,
  ...maintenanceJobs,
] as const;

export type SecJob = (typeof secJobRegistry)[number];

export type SecJobId = SecJob["id"];

export type SecJobTask = SecJob["task"];

export const SEC_JOB_COUNT = secJobRegistry.length;

const jobIds = new Set<string>();

for (const job of secJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate sec job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getSecJobById(
  id: string,
): SecJob | undefined {
  return secJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getSecJobsByCategory(
  category: SecJob["category"],
): SecJob[] {
  return secJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledSecJobs(): SecJob[] {
  return secJobRegistry.filter(
    (job) => job.enabled,
  );
}
