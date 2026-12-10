import { acknowledgementsJobs } from "./acknowledgements/index.ts";
import { checklistsJobs } from "./checklists/index.ts";
import { documentVersionsJobs } from "./document-versions/index.ts";
import { documentsJobs } from "./documents/index.ts";
import { proceduresJobs } from "./procedures/index.ts";
import { templatesJobs } from "./templates/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const sopJobRegistry = [
  ...acknowledgementsJobs,
  ...checklistsJobs,
  ...documentVersionsJobs,
  ...documentsJobs,
  ...proceduresJobs,
  ...templatesJobs,
  ...maintenanceJobs,
] as const;

export type SopJob = (typeof sopJobRegistry)[number];

export type SopJobId = SopJob["id"];

export type SopJobTask = SopJob["task"];

export const SOP_JOB_COUNT = sopJobRegistry.length;

const jobIds = new Set<string>();

for (const job of sopJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate sop job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getSopJobById(
  id: string,
): SopJob | undefined {
  return sopJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getSopJobsByCategory(
  category: SopJob["category"],
): SopJob[] {
  return sopJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledSopJobs(): SopJob[] {
  return sopJobRegistry.filter(
    (job) => job.enabled,
  );
}
