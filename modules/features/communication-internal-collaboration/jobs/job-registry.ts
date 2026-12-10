import { acknowledgementsJobs } from "./acknowledgements/index.ts";
import { actionItemsJobs } from "./action-items/index.ts";
import { announcementsJobs } from "./announcements/index.ts";
import { escalationsJobs } from "./escalations/index.ts";
import { meetingsJobs } from "./meetings/index.ts";
import { messageThreadsJobs } from "./message-threads/index.ts";
import { sharedDocumentsJobs } from "./shared-documents/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const commsJobRegistry = [
  ...acknowledgementsJobs,
  ...actionItemsJobs,
  ...announcementsJobs,
  ...escalationsJobs,
  ...meetingsJobs,
  ...messageThreadsJobs,
  ...sharedDocumentsJobs,
  ...maintenanceJobs,
] as const;

export type CommsJob = (typeof commsJobRegistry)[number];

export type CommsJobId = CommsJob["id"];

export type CommsJobTask = CommsJob["task"];

export const COMMS_JOB_COUNT = commsJobRegistry.length;

const jobIds = new Set<string>();

for (const job of commsJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate comms job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getCommsJobById(
  id: string,
): CommsJob | undefined {
  return commsJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getCommsJobsByCategory(
  category: CommsJob["category"],
): CommsJob[] {
  return commsJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledCommsJobs(): CommsJob[] {
  return commsJobRegistry.filter(
    (job) => job.enabled,
  );
}
