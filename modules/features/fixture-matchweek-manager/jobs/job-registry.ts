import { competitionJobs } from "./competitions/index.ts";
import { fixtureJobs } from "./fixtures/index.ts";
import { matchweekJobs } from "./matchweeks/index.ts";
import { matchweekTaskJobs } from "./matchweek-tasks/index.ts";
import { kickoffChangeJobs } from "./kickoff-changes/index.ts";
import { matchdaySquadJobs } from "./matchday-squads/index.ts";
import { matchReportJobs } from "./match-reports/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const fixtureMatchweekJobRegistry = [
  ...competitionJobs,
  ...fixtureJobs,
  ...matchweekJobs,
  ...matchweekTaskJobs,
  ...kickoffChangeJobs,
  ...matchdaySquadJobs,
  ...matchReportJobs,
  ...maintenanceJobs,
] as const;

export type FixtureMatchweekJob =
  (typeof fixtureMatchweekJobRegistry)[number];

export type FixtureMatchweekJobId = FixtureMatchweekJob["id"];

export type FixtureMatchweekJobTask = FixtureMatchweekJob["task"];

export const FIXTURE_MATCHWEEK_JOB_COUNT =
  fixtureMatchweekJobRegistry.length;

const jobIds = new Set<string>();

for (const job of fixtureMatchweekJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate fixture-matchweek job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (FIXTURE_MATCHWEEK_JOB_COUNT !== 18) {
  throw new Error(
    `Expected 18 fixture-matchweek jobs, found ${FIXTURE_MATCHWEEK_JOB_COUNT}`,
  );
}

export function getFixtureMatchweekJobById(
  id: string,
): FixtureMatchweekJob | undefined {
  return fixtureMatchweekJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getFixtureMatchweekJobsByCategory(
  category: FixtureMatchweekJob["category"],
): FixtureMatchweekJob[] {
  return fixtureMatchweekJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledFixtureMatchweekJobs(): FixtureMatchweekJob[] {
  return fixtureMatchweekJobRegistry.filter(
    (job) => job.enabled,
  );
}
