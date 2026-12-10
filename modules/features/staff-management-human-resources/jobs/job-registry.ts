import { contractsJobs } from "./contracts/index.ts";
import { departmentTransfersJobs } from "./department-transfers/index.ts";
import { disciplinaryCasesJobs } from "./disciplinary-cases/index.ts";
import { documentsJobs } from "./documents/index.ts";
import { feedbackJobs } from "./feedback/index.ts";
import { grievancesJobs } from "./grievances/index.ts";
import { leaveRequestsJobs } from "./leave-requests/index.ts";
import { offboardingTasksJobs } from "./offboarding-tasks/index.ts";
import { onboardingTasksJobs } from "./onboarding-tasks/index.ts";
import { performanceReviewsJobs } from "./performance-reviews/index.ts";
import { shiftsJobs } from "./shifts/index.ts";
import { staffJobs } from "./staff/index.ts";
import { trainingRecordsJobs } from "./training-records/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const hrJobRegistry = [
  ...contractsJobs,
  ...departmentTransfersJobs,
  ...disciplinaryCasesJobs,
  ...documentsJobs,
  ...feedbackJobs,
  ...grievancesJobs,
  ...leaveRequestsJobs,
  ...offboardingTasksJobs,
  ...onboardingTasksJobs,
  ...performanceReviewsJobs,
  ...shiftsJobs,
  ...staffJobs,
  ...trainingRecordsJobs,
  ...maintenanceJobs,
] as const;

export type HrJob = (typeof hrJobRegistry)[number];

export type HrJobId = HrJob["id"];

export type HrJobTask = HrJob["task"];

export const HR_JOB_COUNT = hrJobRegistry.length;

const jobIds = new Set<string>();

for (const job of hrJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate hr job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getHrJobById(
  id: string,
): HrJob | undefined {
  return hrJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getHrJobsByCategory(
  category: HrJob["category"],
): HrJob[] {
  return hrJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledHrJobs(): HrJob[] {
  return hrJobRegistry.filter(
    (job) => job.enabled,
  );
}
