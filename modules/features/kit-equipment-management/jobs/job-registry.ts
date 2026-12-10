import { issuesJobs } from "./issues/index.ts";
import { itemsJobs } from "./items/index.ts";
import { laundryBatchesJobs } from "./laundry-batches/index.ts";
import { matchdayKitPlansJobs } from "./matchday-kit-plans/index.ts";
import { ordersJobs } from "./orders/index.ts";
import { readinessChecklistsJobs } from "./readiness-checklists/index.ts";
import { repairsJobs } from "./repairs/index.ts";
import { stockLevelsJobs } from "./stock-levels/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const kitJobRegistry = [
  ...issuesJobs,
  ...itemsJobs,
  ...laundryBatchesJobs,
  ...matchdayKitPlansJobs,
  ...ordersJobs,
  ...readinessChecklistsJobs,
  ...repairsJobs,
  ...stockLevelsJobs,
  ...maintenanceJobs,
] as const;

export type KitJob = (typeof kitJobRegistry)[number];

export type KitJobId = KitJob["id"];

export type KitJobTask = KitJob["task"];

export const KIT_JOB_COUNT = kitJobRegistry.length;

const jobIds = new Set<string>();

for (const job of kitJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate kit job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getKitJobById(
  id: string,
): KitJob | undefined {
  return kitJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getKitJobsByCategory(
  category: KitJob["category"],
): KitJob[] {
  return kitJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledKitJobs(): KitJob[] {
  return kitJobRegistry.filter(
    (job) => job.enabled,
  );
}
