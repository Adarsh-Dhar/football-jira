import { gamePlanJobs } from "./game-plans/index.ts";
import { formationJobs } from "./formations/index.ts";
import { setPieceJobs } from "./set-pieces/index.ts";
import { oppositionAnalysisJobs } from "./opposition-analyses/index.ts";
import { playerRoleJobs } from "./player-roles/index.ts";
import { lineupJobs } from "./lineups/index.ts";
import { videoSessionJobs } from "./video-sessions/index.ts";
import { decisionJobs } from "./decisions/index.ts";
import { decisionOptionJobs } from "./decision-options/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const tactJobRegistry = [
  ...gamePlanJobs,
  ...formationJobs,
  ...setPieceJobs,
  ...oppositionAnalysisJobs,
  ...playerRoleJobs,
  ...lineupJobs,
  ...videoSessionJobs,
  ...decisionJobs,
  ...decisionOptionJobs,
  ...maintenanceJobs,
] as const;

export type TactJob = (typeof tactJobRegistry)[number];

export type TactJobId = TactJob["id"];

export type TactJobTask = TactJob["task"];

export const TACT_JOB_COUNT = tactJobRegistry.length;

const jobIds = new Set<string>();

for (const job of tactJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate tact job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getTactJobById(
  id: string,
): TactJob | undefined {
  return tactJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getTactJobsByCategory(
  category: TactJob["category"],
): TactJob[] {
  return tactJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledTactJobs(): TactJob[] {
  return tactJobRegistry.filter(
    (job) => job.enabled,
  );
}
