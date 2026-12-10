import { careerDevelopmentJobs } from "./career-development/index.ts";
import { checkInsJobs } from "./check-ins/index.ts";
import { counsellingAppointmentsJobs } from "./counselling-appointments/index.ts";
import { familySupportJobs } from "./family-support/index.ts";
import { financialEducationJobs } from "./financial-education/index.ts";
import { grievancesJobs } from "./grievances/index.ts";
import { languageSupportJobs } from "./language-support/index.ts";
import { profilesJobs } from "./profiles/index.ts";
import { relocationAssistanceJobs } from "./relocation-assistance/index.ts";
import { retirementTransitionJobs } from "./retirement-transition/index.ts";
import { supportRequestsJobs } from "./support-requests/index.ts";
import { workloadConcernsJobs } from "./workload-concerns/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const welfJobRegistry = [
  ...careerDevelopmentJobs,
  ...checkInsJobs,
  ...counsellingAppointmentsJobs,
  ...familySupportJobs,
  ...financialEducationJobs,
  ...grievancesJobs,
  ...languageSupportJobs,
  ...profilesJobs,
  ...relocationAssistanceJobs,
  ...retirementTransitionJobs,
  ...supportRequestsJobs,
  ...workloadConcernsJobs,
  ...maintenanceJobs,
] as const;

export type WelfJob = (typeof welfJobRegistry)[number];

export type WelfJobId = WelfJob["id"];

export type WelfJobTask = WelfJob["task"];

export const WELF_JOB_COUNT = welfJobRegistry.length;

const jobIds = new Set<string>();

for (const job of welfJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate welf job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getWelfJobById(
  id: string,
): WelfJob | undefined {
  return welfJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getWelfJobsByCategory(
  category: WelfJob["category"],
): WelfJob[] {
  return welfJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledWelfJobs(): WelfJob[] {
  return welfJobRegistry.filter(
    (job) => job.enabled,
  );
}
