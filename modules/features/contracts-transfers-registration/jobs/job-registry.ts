import { contractJobs } from "./contracts/index.ts";
import { renewalJobs } from "./renewals/index.ts";
import { loanJobs } from "./loans/index.ts";
import { transferJobs } from "./transfers/index.ts";
import { registrationJobs } from "./registrations/index.ts";
import { transferWindowJobs } from "./transfer-windows/index.ts";
import { agentJobs } from "./agents/index.ts";
import { obligationJobs } from "./obligations/index.ts";
import { workPermitJobs } from "./work-permits/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const ctrJobRegistry = [
  ...contractJobs,
  ...renewalJobs,
  ...loanJobs,
  ...transferJobs,
  ...registrationJobs,
  ...transferWindowJobs,
  ...agentJobs,
  ...obligationJobs,
  ...workPermitJobs,
  ...maintenanceJobs,
] as const;

export type CtrJob = (typeof ctrJobRegistry)[number];

export type CtrJobId = CtrJob["id"];

export type CtrJobTask = CtrJob["task"];

export const CTR_JOB_COUNT = ctrJobRegistry.length;

const jobIds = new Set<string>();

for (const job of ctrJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate ctr job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getCtrJobById(
  id: string,
): CtrJob | undefined {
  return ctrJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getCtrJobsByCategory(
  category: CtrJob["category"],
): CtrJob[] {
  return ctrJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledCtrJobs(): CtrJob[] {
  return ctrJobRegistry.filter(
    (job) => job.enabled,
  );
}
