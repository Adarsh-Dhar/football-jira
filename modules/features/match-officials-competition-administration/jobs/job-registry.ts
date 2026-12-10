import { adminReportsJobs } from "./admin-reports/index.ts";
import { appealDeadlinesJobs } from "./appeal-deadlines/index.ts";
import { competitionRegistrationsJobs } from "./competition-registrations/index.ts";
import { competitionRulesJobs } from "./competition-rules/index.ts";
import { correspondenceJobs } from "./correspondence/index.ts";
import { deadlinesJobs } from "./deadlines/index.ts";
import { disciplinaryNoticesJobs } from "./disciplinary-notices/index.ts";
import { eligibilityChecksJobs } from "./eligibility-checks/index.ts";
import { matchDocumentsJobs } from "./match-documents/index.ts";
import { matchOfficialsJobs } from "./match-officials/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const compJobRegistry = [
  ...adminReportsJobs,
  ...appealDeadlinesJobs,
  ...competitionRegistrationsJobs,
  ...competitionRulesJobs,
  ...correspondenceJobs,
  ...deadlinesJobs,
  ...disciplinaryNoticesJobs,
  ...eligibilityChecksJobs,
  ...matchDocumentsJobs,
  ...matchOfficialsJobs,
  ...maintenanceJobs,
] as const;

export type CompJob = (typeof compJobRegistry)[number];

export type CompJobId = CompJob["id"];

export type CompJobTask = CompJob["task"];

export const COMP_JOB_COUNT = compJobRegistry.length;

const jobIds = new Set<string>();

for (const job of compJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate comp job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getCompJobById(
  id: string,
): CompJob | undefined {
  return compJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getCompJobsByCategory(
  category: CompJob["category"],
): CompJob[] {
  return compJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledCompJobs(): CompJob[] {
  return compJobRegistry.filter(
    (job) => job.enabled,
  );
}
