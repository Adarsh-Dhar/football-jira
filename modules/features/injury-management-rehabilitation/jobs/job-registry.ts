import { injuryJobs } from "./injuries/index.ts";
import { assessmentJobs } from "./assessments/index.ts";
import { treatmentPlanJobs } from "./treatment-plans/index.ts";
import { rehabSessionJobs } from "./rehab-sessions/index.ts";
import { milestoneJobs } from "./milestones/index.ts";
import { trainingRestrictionJobs } from "./training-restrictions/index.ts";
import { availabilityJobs } from "./availability/index.ts";
import { returnToTrainingJobs } from "./return-to-training/index.ts";
import { clearanceJobs } from "./clearances/index.ts";
import { staffAssignmentJobs } from "./staff-assignments/index.ts";
import { reportJobs } from "./reports/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const injuryManagementJobRegistry = [
  ...injuryJobs,
  ...assessmentJobs,
  ...treatmentPlanJobs,
  ...rehabSessionJobs,
  ...milestoneJobs,
  ...trainingRestrictionJobs,
  ...availabilityJobs,
  ...returnToTrainingJobs,
  ...clearanceJobs,
  ...staffAssignmentJobs,
  ...reportJobs,
  ...maintenanceJobs,
] as const;

export type InjuryManagementJob =
  (typeof injuryManagementJobRegistry)[number];

export type InjuryManagementJobId = InjuryManagementJob["id"];

export type InjuryManagementJobTask = InjuryManagementJob["task"];

export const INJURY_MANAGEMENT_JOB_COUNT =
  injuryManagementJobRegistry.length;

const jobIds = new Set<string>();

for (const job of injuryManagementJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate injury-management job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (INJURY_MANAGEMENT_JOB_COUNT !== 19) {
  throw new Error(
    `Expected 19 injury-management jobs, found ${INJURY_MANAGEMENT_JOB_COUNT}`,
  );
}

export function getInjuryManagementJobById(
  id: string,
): InjuryManagementJob | undefined {
  return injuryManagementJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getInjuryManagementJobsByCategory(
  category: InjuryManagementJob["category"],
): InjuryManagementJob[] {
  return injuryManagementJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledInjuryManagementJobs(): InjuryManagementJob[] {
  return injuryManagementJobRegistry.filter(
    (job) => job.enabled,
  );
}
