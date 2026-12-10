import { cateringOrdersJobs } from "./catering-orders/index.ts";
import { dietaryRequirementsJobs } from "./dietary-requirements/index.ts";
import { feedbackJobs } from "./feedback/index.ts";
import { matchdayCateringJobs } from "./matchday-catering/index.ts";
import { mealPlansJobs } from "./meal-plans/index.ts";
import { menusJobs } from "./menus/index.ts";
import { stockItemsJobs } from "./stock-items/index.ts";
import { supplementApprovalsJobs } from "./supplement-approvals/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const nutrJobRegistry = [
  ...cateringOrdersJobs,
  ...dietaryRequirementsJobs,
  ...feedbackJobs,
  ...matchdayCateringJobs,
  ...mealPlansJobs,
  ...menusJobs,
  ...stockItemsJobs,
  ...supplementApprovalsJobs,
  ...maintenanceJobs,
] as const;

export type NutrJob = (typeof nutrJobRegistry)[number];

export type NutrJobId = NutrJob["id"];

export type NutrJobTask = NutrJob["task"];

export const NUTR_JOB_COUNT = nutrJobRegistry.length;

const jobIds = new Set<string>();

for (const job of nutrJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate nutr job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getNutrJobById(
  id: string,
): NutrJob | undefined {
  return nutrJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getNutrJobsByCategory(
  category: NutrJob["category"],
): NutrJob[] {
  return nutrJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledNutrJobs(): NutrJob[] {
  return nutrJobRegistry.filter(
    (job) => job.enabled,
  );
}
