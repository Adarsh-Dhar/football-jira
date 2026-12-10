import { budgetPlansJobs } from "./budget-plans/index.ts";
import { calendarEntriesJobs } from "./calendar-entries/index.ts";
import { initiativesJobs } from "./initiatives/index.ts";
import { objectivesJobs } from "./objectives/index.ts";
import { reviewsJobs } from "./reviews/index.ts";
import { seasonsJobs } from "./seasons/index.ts";
import { squadPlansJobs } from "./squad-plans/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const seasonJobRegistry = [
  ...budgetPlansJobs,
  ...calendarEntriesJobs,
  ...initiativesJobs,
  ...objectivesJobs,
  ...reviewsJobs,
  ...seasonsJobs,
  ...squadPlansJobs,
  ...maintenanceJobs,
] as const;

export type SeasonJob = (typeof seasonJobRegistry)[number];

export type SeasonJobId = SeasonJob["id"];

export type SeasonJobTask = SeasonJob["task"];

export const SEASON_JOB_COUNT = seasonJobRegistry.length;

const jobIds = new Set<string>();

for (const job of seasonJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate season job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getSeasonJobById(
  id: string,
): SeasonJob | undefined {
  return seasonJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getSeasonJobsByCategory(
  category: SeasonJob["category"],
): SeasonJob[] {
  return seasonJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledSeasonJobs(): SeasonJob[] {
  return seasonJobRegistry.filter(
    (job) => job.enabled,
  );
}
