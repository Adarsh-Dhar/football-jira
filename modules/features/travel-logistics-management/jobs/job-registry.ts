import { bookingsJobs } from "./bookings/index.ts";
import { disruptionsJobs } from "./disruptions/index.ts";
import { equipmentShipmentsJobs } from "./equipment-shipments/index.ts";
import { itinerariesJobs } from "./itineraries/index.ts";
import { transfersJobs } from "./transfers/index.ts";
import { travelDocumentsJobs } from "./travel-documents/index.ts";
import { travelSafetyPlansJobs } from "./travel-safety-plans/index.ts";
import { travellerManifestJobs } from "./traveller-manifest/index.ts";
import { tripsJobs } from "./trips/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const logiJobRegistry = [
  ...bookingsJobs,
  ...disruptionsJobs,
  ...equipmentShipmentsJobs,
  ...itinerariesJobs,
  ...transfersJobs,
  ...travelDocumentsJobs,
  ...travelSafetyPlansJobs,
  ...travellerManifestJobs,
  ...tripsJobs,
  ...maintenanceJobs,
] as const;

export type LogiJob = (typeof logiJobRegistry)[number];

export type LogiJobId = LogiJob["id"];

export type LogiJobTask = LogiJob["task"];

export const LOGI_JOB_COUNT = logiJobRegistry.length;

const jobIds = new Set<string>();

for (const job of logiJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate logi job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getLogiJobById(
  id: string,
): LogiJob | undefined {
  return logiJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getLogiJobsByCategory(
  category: LogiJob["category"],
): LogiJob[] {
  return logiJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledLogiJobs(): LogiJob[] {
  return logiJobRegistry.filter(
    (job) => job.enabled,
  );
}
