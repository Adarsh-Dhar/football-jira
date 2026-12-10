import { appearancesJobs } from "./appearances/index.ts";
import { eventReportsJobs } from "./event-reports/index.ts";
import { eventsJobs } from "./events/index.ts";
import { expenditureJobs } from "./expenditure/index.ts";
import { guestsJobs } from "./guests/index.ts";
import { hospitalityPackagesJobs } from "./hospitality-packages/index.ts";
import { partnersJobs } from "./partners/index.ts";
import { registrationsJobs } from "./registrations/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const ceventJobRegistry = [
  ...appearancesJobs,
  ...eventReportsJobs,
  ...eventsJobs,
  ...expenditureJobs,
  ...guestsJobs,
  ...hospitalityPackagesJobs,
  ...partnersJobs,
  ...registrationsJobs,
  ...maintenanceJobs,
] as const;

export type CeventJob = (typeof ceventJobRegistry)[number];

export type CeventJobId = CeventJob["id"];

export type CeventJobTask = CeventJob["task"];

export const CEVENT_JOB_COUNT = ceventJobRegistry.length;

const jobIds = new Set<string>();

for (const job of ceventJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate cevent job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getCeventJobById(
  id: string,
): CeventJob | undefined {
  return ceventJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getCeventJobsByCategory(
  category: CeventJob["category"],
): CeventJob[] {
  return ceventJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledCeventJobs(): CeventJob[] {
  return ceventJobRegistry.filter(
    (job) => job.enabled,
  );
}
