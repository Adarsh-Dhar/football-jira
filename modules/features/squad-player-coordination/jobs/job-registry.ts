import { playerJobs } from "./players/index.ts";
import { squadJobs } from "./squads/index.ts";
import { membershipJobs } from "./memberships/index.ts";
import { availabilityJobs } from "./availability/index.ts";
import { selectionJobs } from "./selections/index.ts";
import { onboardingTaskJobs } from "./onboarding-tasks/index.ts";
import { calendarJobs } from "./calendars/index.ts";
import { emergencyContactJobs } from "./emergency-contacts/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const squadJobRegistry = [
  ...playerJobs,
  ...squadJobs,
  ...membershipJobs,
  ...availabilityJobs,
  ...selectionJobs,
  ...onboardingTaskJobs,
  ...calendarJobs,
  ...emergencyContactJobs,
  ...maintenanceJobs,
] as const;

export type SquadJob =
  (typeof squadJobRegistry)[number];

export type SquadJobId = SquadJob["id"];

export type SquadJobTask = SquadJob["task"];

export const SQUAD_JOB_COUNT =
  squadJobRegistry.length;

const jobIds = new Set<string>();

for (const job of squadJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate squad job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (SQUAD_JOB_COUNT !== 18) {
  throw new Error(
    `Expected 18 squad jobs, found ${SQUAD_JOB_COUNT}`,
  );
}

export function getSquadJobById(
  id: string,
): SquadJob | undefined {
  return squadJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getSquadJobsByCategory(
  category: SquadJob["category"],
): SquadJob[] {
  return squadJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledSquadJobs(): SquadJob[] {
  return squadJobRegistry.filter(
    (job) => job.enabled,
  );
}
