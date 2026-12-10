import { accommodationsJobs } from "./accommodations/index.ts";
import { familyTravelJobs } from "./family-travel/index.ts";
import { housingSupportJobs } from "./housing-support/index.ts";
import { relocationCasesJobs } from "./relocation-cases/index.ts";
import { relocationTasksJobs } from "./relocation-tasks/index.ts";
import { reservationsJobs } from "./reservations/index.ts";
import { roomAllocationsJobs } from "./room-allocations/index.ts";
import { visaApplicationsJobs } from "./visa-applications/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const accomJobRegistry = [
  ...accommodationsJobs,
  ...familyTravelJobs,
  ...housingSupportJobs,
  ...relocationCasesJobs,
  ...relocationTasksJobs,
  ...reservationsJobs,
  ...roomAllocationsJobs,
  ...visaApplicationsJobs,
  ...maintenanceJobs,
] as const;

export type AccomJob = (typeof accomJobRegistry)[number];

export type AccomJobId = AccomJob["id"];

export type AccomJobTask = AccomJob["task"];

export const ACCOM_JOB_COUNT = accomJobRegistry.length;

const jobIds = new Set<string>();

for (const job of accomJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate accom job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getAccomJobById(
  id: string,
): AccomJob | undefined {
  return accomJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getAccomJobsByCategory(
  category: AccomJob["category"],
): AccomJob[] {
  return accomJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledAccomJobs(): AccomJob[] {
  return accomJobRegistry.filter(
    (job) => job.enabled,
  );
}
