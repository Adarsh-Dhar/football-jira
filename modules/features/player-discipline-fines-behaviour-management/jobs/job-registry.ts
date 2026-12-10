import { appealsJobs } from "./appeals/index.ts";
import { categoriesJobs } from "./categories/index.ts";
import { exemptionsJobs } from "./exemptions/index.ts";
import { fineFundEntriesJobs } from "./fine-fund-entries/index.ts";
import { incidentsJobs } from "./incidents/index.ts";
import { policiesJobs } from "./policies/index.ts";
import { reportsJobs } from "./reports/index.ts";
import { sanctionNotificationsJobs } from "./sanction-notifications/index.ts";
import { sanctionsJobs } from "./sanctions/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const discJobRegistry = [
  ...appealsJobs,
  ...categoriesJobs,
  ...exemptionsJobs,
  ...fineFundEntriesJobs,
  ...incidentsJobs,
  ...policiesJobs,
  ...reportsJobs,
  ...sanctionNotificationsJobs,
  ...sanctionsJobs,
  ...maintenanceJobs,
] as const;

export type DiscJob = (typeof discJobRegistry)[number];

export type DiscJobId = DiscJob["id"];

export type DiscJobTask = DiscJob["task"];

export const DISC_JOB_COUNT = discJobRegistry.length;

const jobIds = new Set<string>();

for (const job of discJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate disc job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getDiscJobById(
  id: string,
): DiscJob | undefined {
  return discJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getDiscJobsByCategory(
  category: DiscJob["category"],
): DiscJob[] {
  return discJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledDiscJobs(): DiscJob[] {
  return discJobRegistry.filter(
    (job) => job.enabled,
  );
}
