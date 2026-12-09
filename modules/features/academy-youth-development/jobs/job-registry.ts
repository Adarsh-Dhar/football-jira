import { playerJobs } from "./players/index.ts";
import { guardianJobs } from "./guardians/index.ts";
import { teamJobs } from "./teams/index.ts";
import { coachJobs } from "./coaches/index.ts";
import { trainingJobs } from "./training/index.ts";
import { attendanceJobs } from "./attendance/index.ts";
import { developmentJobs } from "./development/index.ts";
import { trialJobs } from "./trials/index.ts";
import { registrationJobs } from "./registrations/index.ts";
import { contractJobs } from "./contracts/index.ts";
import { pathwayJobs } from "./pathways/index.ts";
import { safeguardingJobs } from "./safeguarding/index.ts";
import { documentJobs } from "./documents/index.ts";
import { academyEventJobs } from "./events/index.ts";
import { notificationJobs } from "./notifications/index.ts";
import { integrationJobs } from "./integrations/index.ts";
import { reportJobs } from "./reports/index.ts";
import { educationJobs } from "./education/index.ts";
import { scholarshipJobs } from "./scholarships/index.ts";
import { placementJobs } from "./placements/index.ts";
import { fixtureJobs } from "./fixtures/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const academyJobRegistry = [
  ...playerJobs,
  ...guardianJobs,
  ...teamJobs,
  ...coachJobs,
  ...trainingJobs,
  ...attendanceJobs,
  ...developmentJobs,
  ...trialJobs,
  ...registrationJobs,
  ...contractJobs,
  ...pathwayJobs,
  ...safeguardingJobs,
  ...documentJobs,
  ...academyEventJobs,
  ...notificationJobs,
  ...integrationJobs,
  ...reportJobs,
  ...educationJobs,
  ...scholarshipJobs,
  ...placementJobs,
  ...fixtureJobs,
  ...maintenanceJobs,
] as const;

export type AcademyJob = (typeof academyJobRegistry)[number];

export type AcademyJobId = AcademyJob["id"];

export type AcademyJobTask = AcademyJob["task"];

export const ACADEMY_JOB_COUNT =
  academyJobRegistry.length;

const jobIds = new Set<string>();

for (const job of academyJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate Academy job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (ACADEMY_JOB_COUNT !== 84) {
  throw new Error(
    `Expected 84 Academy jobs, found ${ACADEMY_JOB_COUNT}`,
  );
}

export function getAcademyJobById(
  id: string,
): AcademyJob | undefined {
  return academyJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getAcademyJobsByCategory(
  category: AcademyJob["category"],
): AcademyJob[] {
  return academyJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledAcademyJobs(): AcademyJob[] {
  return academyJobRegistry.filter(
    (job) => job.enabled,
  );
}
