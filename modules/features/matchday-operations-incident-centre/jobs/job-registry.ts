import { checklistItemsJobs } from "./checklist-items/index.ts";
import { emergencyProceduresJobs } from "./emergency-procedures/index.ts";
import { incidentsJobs } from "./incidents/index.ts";
import { matchdayPlansJobs } from "./matchday-plans/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const mdayJobRegistry = [
  ...checklistItemsJobs,
  ...emergencyProceduresJobs,
  ...incidentsJobs,
  ...matchdayPlansJobs,
  ...maintenanceJobs,
] as const;

export type MdayJob = (typeof mdayJobRegistry)[number];

export type MdayJobId = MdayJob["id"];

export type MdayJobTask = MdayJob["task"];

export const MDAY_JOB_COUNT = mdayJobRegistry.length;

const jobIds = new Set<string>();

for (const job of mdayJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate mday job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getMdayJobById(
  id: string,
): MdayJob | undefined {
  return mdayJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getMdayJobsByCategory(
  category: MdayJob["category"],
): MdayJob[] {
  return mdayJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledMdayJobs(): MdayJob[] {
  return mdayJobRegistry.filter(
    (job) => job.enabled,
  );
}
