import { assetLibraryJobs } from "./asset-library/index.ts";
import { brandPartnershipsJobs } from "./brand-partnerships/index.ts";
import { brandProfilesJobs } from "./brand-profiles/index.ts";
import { briefingsJobs } from "./briefings/index.ts";
import { contentCalendarJobs } from "./content-calendar/index.ts";
import { imageRightsConsentsJobs } from "./image-rights-consents/index.ts";
import { mediaAppearancesJobs } from "./media-appearances/index.ts";
import { mediaRequestsJobs } from "./media-requests/index.ts";
import { mediaTrainingJobs } from "./media-training/index.ts";
import { reputationIncidentsJobs } from "./reputation-incidents/index.ts";
import { sponsorObligationsJobs } from "./sponsor-obligations/index.ts";
import { statementsJobs } from "./statements/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const pprJobRegistry = [
  ...assetLibraryJobs,
  ...brandPartnershipsJobs,
  ...brandProfilesJobs,
  ...briefingsJobs,
  ...contentCalendarJobs,
  ...imageRightsConsentsJobs,
  ...mediaAppearancesJobs,
  ...mediaRequestsJobs,
  ...mediaTrainingJobs,
  ...reputationIncidentsJobs,
  ...sponsorObligationsJobs,
  ...statementsJobs,
  ...maintenanceJobs,
] as const;

export type PprJob = (typeof pprJobRegistry)[number];

export type PprJobId = PprJob["id"];

export type PprJobTask = PprJob["task"];

export const PPR_JOB_COUNT = pprJobRegistry.length;

const jobIds = new Set<string>();

for (const job of pprJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate ppr job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getPprJobById(
  id: string,
): PprJob | undefined {
  return pprJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getPprJobsByCategory(
  category: PprJob["category"],
): PprJob[] {
  return pprJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledPprJobs(): PprJob[] {
  return pprJobRegistry.filter(
    (job) => job.enabled,
  );
}
