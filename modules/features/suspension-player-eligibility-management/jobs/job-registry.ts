import { cardEventJobs } from "./card-events/index.ts";
import { thresholdRuleJobs } from "./threshold-rules/index.ts";
import { suspensionJobs } from "./suspensions/index.ts";
import { suspensionMatchJobs } from "./suspension-matches/index.ts";
import { appealJobs } from "./appeals/index.ts";
import { eligibilityCheckJobs } from "./eligibility-checks/index.ts";
import { internalRestrictionJobs } from "./internal-restrictions/index.ts";
import { squadAlertJobs } from "./squad-alerts/index.ts";
import { reportJobs } from "./reports/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const eligJobRegistry = [
  ...cardEventJobs,
  ...thresholdRuleJobs,
  ...suspensionJobs,
  ...suspensionMatchJobs,
  ...appealJobs,
  ...eligibilityCheckJobs,
  ...internalRestrictionJobs,
  ...squadAlertJobs,
  ...reportJobs,
  ...maintenanceJobs,
] as const;

export type EligJob =
  (typeof eligJobRegistry)[number];

export type EligJobId = EligJob["id"];

export type EligJobTask = EligJob["task"];

export const ELIG_JOB_COUNT = eligJobRegistry.length;

const jobIds = new Set<string>();

for (const job of eligJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate elig job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (ELIG_JOB_COUNT !== 15) {
  throw new Error(
    `Expected 15 elig jobs, found ${ELIG_JOB_COUNT}`,
  );
}

export function getEligJobById(
  id: string,
): EligJob | undefined {
  return eligJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getEligJobsByCategory(
  category: EligJob["category"],
): EligJob[] {
  return eligJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledEligJobs(): EligJob[] {
  return eligJobRegistry.filter(
    (job) => job.enabled,
  );
}
