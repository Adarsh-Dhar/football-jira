import { accreditationsJobs } from "./accreditations/index.ts";
import { mediaRequestsJobs } from "./media-requests/index.ts";
import { pressConferencesJobs } from "./press-conferences/index.ts";
import { statementsJobs } from "./statements/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const mediaJobRegistry = [
  ...accreditationsJobs,
  ...mediaRequestsJobs,
  ...pressConferencesJobs,
  ...statementsJobs,
  ...maintenanceJobs,
] as const;

export type MediaJob = (typeof mediaJobRegistry)[number];

export type MediaJobId = MediaJob["id"];

export type MediaJobTask = MediaJob["task"];

export const MEDIA_JOB_COUNT = mediaJobRegistry.length;

const jobIds = new Set<string>();

for (const job of mediaJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate media job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getMediaJobById(
  id: string,
): MediaJob | undefined {
  return mediaJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getMediaJobsByCategory(
  category: MediaJob["category"],
): MediaJob[] {
  return mediaJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledMediaJobs(): MediaJob[] {
  return mediaJobRegistry.filter(
    (job) => job.enabled,
  );
}
