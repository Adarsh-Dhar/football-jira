import { acknowledgementsJobs } from "./acknowledgements/index.ts";
import { auditActionsJobs } from "./audit-actions/index.ts";
import { auditsJobs } from "./audits/index.ts";
import { declarationsJobs } from "./declarations/index.ts";
import { giftsHospitalityJobs } from "./gifts-hospitality/index.ts";
import { integrityReportsJobs } from "./integrity-reports/index.ts";
import { investigationsJobs } from "./investigations/index.ts";
import { policiesJobs } from "./policies/index.ts";
import { safeguardingCasesJobs } from "./safeguarding-cases/index.ts";
import { trainingCompletionsJobs } from "./training-completions/index.ts";
import { trainingCoursesJobs } from "./training-courses/index.ts";
import { whistleblowingReportsJobs } from "./whistleblowing-reports/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const ethicsJobRegistry = [
  ...acknowledgementsJobs,
  ...auditActionsJobs,
  ...auditsJobs,
  ...declarationsJobs,
  ...giftsHospitalityJobs,
  ...integrityReportsJobs,
  ...investigationsJobs,
  ...policiesJobs,
  ...safeguardingCasesJobs,
  ...trainingCompletionsJobs,
  ...trainingCoursesJobs,
  ...whistleblowingReportsJobs,
  ...maintenanceJobs,
] as const;

export type EthicsJob = (typeof ethicsJobRegistry)[number];

export type EthicsJobId = EthicsJob["id"];

export type EthicsJobTask = EthicsJob["task"];

export const ETHICS_JOB_COUNT = ethicsJobRegistry.length;

const jobIds = new Set<string>();

for (const job of ethicsJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate ethics job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getEthicsJobById(
  id: string,
): EthicsJob | undefined {
  return ethicsJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getEthicsJobsByCategory(
  category: EthicsJob["category"],
): EthicsJob[] {
  return ethicsJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledEthicsJobs(): EthicsJob[] {
  return ethicsJobRegistry.filter(
    (job) => job.enabled,
  );
}
