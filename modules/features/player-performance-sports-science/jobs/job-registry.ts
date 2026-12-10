import { gpsImportJobs } from "./gps-imports/index.ts";
import { trainingLoadJobs } from "./training-loads/index.ts";
import { workloadAlertJobs } from "./workload-alerts/index.ts";
import { fitnessTestJobs } from "./fitness-tests/index.ts";
import { fitnessResultJobs } from "./fitness-results/index.ts";
import { programmeJobs } from "./programmes/index.ts";
import { objectiveJobs } from "./objectives/index.ts";
import { reviewMeetingJobs } from "./review-meetings/index.ts";
import { recoveryActivityJobs } from "./recovery-activities/index.ts";
import { matchSummaryJobs } from "./match-summaries/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const perfSportsScienceJobRegistry = [
  ...gpsImportJobs,
  ...trainingLoadJobs,
  ...workloadAlertJobs,
  ...fitnessTestJobs,
  ...fitnessResultJobs,
  ...programmeJobs,
  ...objectiveJobs,
  ...reviewMeetingJobs,
  ...recoveryActivityJobs,
  ...matchSummaryJobs,
  ...maintenanceJobs,
] as const;

export type PerfSportsScienceJob =
  (typeof perfSportsScienceJobRegistry)[number];

export type PerfSportsScienceJobId = PerfSportsScienceJob["id"];

export type PerfSportsScienceJobTask = PerfSportsScienceJob["task"];

export const PERF_SPORTS_SCIENCE_JOB_COUNT =
  perfSportsScienceJobRegistry.length;

const jobIds = new Set<string>();

for (const job of perfSportsScienceJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate perf-sports-science job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (PERF_SPORTS_SCIENCE_JOB_COUNT !== 20) {
  throw new Error(
    `Expected 20 perf-sports-science jobs, found ${PERF_SPORTS_SCIENCE_JOB_COUNT}`,
  );
}

export function getPerfSportsScienceJobById(
  id: string,
): PerfSportsScienceJob | undefined {
  return perfSportsScienceJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getPerfSportsScienceJobsByCategory(
  category: PerfSportsScienceJob["category"],
): PerfSportsScienceJob[] {
  return perfSportsScienceJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledPerfSportsScienceJobs(): PerfSportsScienceJob[] {
  return perfSportsScienceJobRegistry.filter(
    (job) => job.enabled,
  );
}
