import { assetsJobs } from "./assets/index.ts";
import { bookingsJobs } from "./bookings/index.ts";
import { cleaningSchedulesJobs } from "./cleaning-schedules/index.ts";
import { contractorsJobs } from "./contractors/index.ts";
import { facilitiesJobs } from "./facilities/index.ts";
import { incidentsJobs } from "./incidents/index.ts";
import { inspectionsJobs } from "./inspections/index.ts";
import { maintenanceSchedulesJobs } from "./maintenance-schedules/index.ts";
import { repairRequestsJobs } from "./repair-requests/index.ts";
import { vehiclesJobs } from "./vehicles/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const facJobRegistry = [
  ...assetsJobs,
  ...bookingsJobs,
  ...cleaningSchedulesJobs,
  ...contractorsJobs,
  ...facilitiesJobs,
  ...incidentsJobs,
  ...inspectionsJobs,
  ...maintenanceSchedulesJobs,
  ...repairRequestsJobs,
  ...vehiclesJobs,
  ...maintenanceJobs,
] as const;

export type FacJob = (typeof facJobRegistry)[number];

export type FacJobId = FacJob["id"];

export type FacJobTask = FacJob["task"];

export const FAC_JOB_COUNT = facJobRegistry.length;

const jobIds = new Set<string>();

for (const job of facJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate fac job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getFacJobById(
  id: string,
): FacJob | undefined {
  return facJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getFacJobsByCategory(
  category: FacJob["category"],
): FacJob[] {
  return facJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledFacJobs(): FacJob[] {
  return facJobRegistry.filter(
    (job) => job.enabled,
  );
}
