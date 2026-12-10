import { approvalsJobs } from "./approvals/index.ts";
import { dueDiligenceJobs } from "./due-diligence/index.ts";
import { medicalRequestsJobs } from "./medical-requests/index.ts";
import { meetingsJobs } from "./meetings/index.ts";
import { reportsJobs } from "./reports/index.ts";
import { scoutingAssignmentsJobs } from "./scouting-assignments/index.ts";
import { scoutingReportsJobs } from "./scouting-reports/index.ts";
import { shortlistsJobs } from "./shortlists/index.ts";
import { targetsJobs } from "./targets/index.ts";
import { trialsJobs } from "./trials/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const recruitJobRegistry = [
  ...approvalsJobs,
  ...dueDiligenceJobs,
  ...medicalRequestsJobs,
  ...meetingsJobs,
  ...reportsJobs,
  ...scoutingAssignmentsJobs,
  ...scoutingReportsJobs,
  ...shortlistsJobs,
  ...targetsJobs,
  ...trialsJobs,
  ...maintenanceJobs,
] as const;

export type RecruitJob = (typeof recruitJobRegistry)[number];

export type RecruitJobId = RecruitJob["id"];

export type RecruitJobTask = RecruitJob["task"];

export const RECRUIT_JOB_COUNT = recruitJobRegistry.length;

const jobIds = new Set<string>();

for (const job of recruitJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate recruit job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getRecruitJobById(
  id: string,
): RecruitJob | undefined {
  return recruitJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getRecruitJobsByCategory(
  category: RecruitJob["category"],
): RecruitJob[] {
  return recruitJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledRecruitJobs(): RecruitJob[] {
  return recruitJobRegistry.filter(
    (job) => job.enabled,
  );
}
