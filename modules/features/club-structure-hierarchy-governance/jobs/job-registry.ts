import { boardReportsJobs } from "./board-reports/index.ts";
import { decisionRightsJobs } from "./decision-rights/index.ts";
import { delegationsJobs } from "./delegations/index.ts";
import { governanceCalendarJobs } from "./governance-calendar/index.ts";
import { orgChangesJobs } from "./org-changes/index.ts";
import { organisationUnitsJobs } from "./organisation-units/index.ts";
import { policiesJobs } from "./policies/index.ts";
import { raciAssignmentsJobs } from "./raci-assignments/index.ts";
import { roleAssignmentsJobs } from "./role-assignments/index.ts";
import { rolesJobs } from "./roles/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const govJobRegistry = [
  ...boardReportsJobs,
  ...decisionRightsJobs,
  ...delegationsJobs,
  ...governanceCalendarJobs,
  ...orgChangesJobs,
  ...organisationUnitsJobs,
  ...policiesJobs,
  ...raciAssignmentsJobs,
  ...roleAssignmentsJobs,
  ...rolesJobs,
  ...maintenanceJobs,
] as const;

export type GovJob = (typeof govJobRegistry)[number];

export type GovJobId = GovJob["id"];

export type GovJobTask = GovJob["task"];

export const GOV_JOB_COUNT = govJobRegistry.length;

const jobIds = new Set<string>();

for (const job of govJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate gov job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getGovJobById(
  id: string,
): GovJob | undefined {
  return govJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getGovJobsByCategory(
  category: GovJob["category"],
): GovJob[] {
  return govJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledGovJobs(): GovJob[] {
  return govJobRegistry.filter(
    (job) => job.enabled,
  );
}
