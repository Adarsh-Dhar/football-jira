import { departmentJobs } from "./departments/index.ts";
import { memberJobs } from "./members/index.ts";
import { responsibilityJobs } from "./responsibilities/index.ts";
import { objectiveJobs } from "./objectives/index.ts";
import { crossDepartmentRequestJobs } from "./cross-department-requests/index.ts";
import { departmentEventJobs } from "./events/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const departmentManagementJobRegistry = [
  ...departmentJobs,
  ...memberJobs,
  ...responsibilityJobs,
  ...objectiveJobs,
  ...crossDepartmentRequestJobs,
  ...departmentEventJobs,
  ...maintenanceJobs,
] as const;

export type DepartmentManagementJob =
  (typeof departmentManagementJobRegistry)[number];

export type DepartmentManagementJobId =
  DepartmentManagementJob["id"];

export type DepartmentManagementJobTask =
  DepartmentManagementJob["task"];

export const DEPARTMENT_MANAGEMENT_JOB_COUNT =
  departmentManagementJobRegistry.length;

const jobIds = new Set<string>();

for (const job of departmentManagementJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate department-management job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getDepartmentManagementJobById(
  id: string,
): DepartmentManagementJob | undefined {
  return departmentManagementJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getDepartmentManagementJobsByCategory(
  category: DepartmentManagementJob["category"],
): DepartmentManagementJob[] {
  return departmentManagementJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledDepartmentManagementJobs(): DepartmentManagementJob[] {
  return departmentManagementJobRegistry.filter(
    (job) => job.enabled,
  );
}
