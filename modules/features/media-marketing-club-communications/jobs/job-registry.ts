import { approvalsJobs } from "./approvals/index.ts";
import { calendarEntriesJobs } from "./calendar-entries/index.ts";
import { campaignsJobs } from "./campaigns/index.ts";
import { contentItemsJobs } from "./content-items/index.ts";
import { crisisCasesJobs } from "./crisis-cases/index.ts";
import { interviewsJobs } from "./interviews/index.ts";
import { performanceReportsJobs } from "./performance-reports/index.ts";
import { productionRequestsJobs } from "./production-requests/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const mktgJobRegistry = [
  ...approvalsJobs,
  ...calendarEntriesJobs,
  ...campaignsJobs,
  ...contentItemsJobs,
  ...crisisCasesJobs,
  ...interviewsJobs,
  ...performanceReportsJobs,
  ...productionRequestsJobs,
  ...maintenanceJobs,
] as const;

export type MktgJob = (typeof mktgJobRegistry)[number];

export type MktgJobId = MktgJob["id"];

export type MktgJobTask = MktgJob["task"];

export const MKTG_JOB_COUNT = mktgJobRegistry.length;

const jobIds = new Set<string>();

for (const job of mktgJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate mktg job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getMktgJobById(
  id: string,
): MktgJob | undefined {
  return mktgJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getMktgJobsByCategory(
  category: MktgJob["category"],
): MktgJob[] {
  return mktgJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledMktgJobs(): MktgJob[] {
  return mktgJobRegistry.filter(
    (job) => job.enabled,
  );
}
