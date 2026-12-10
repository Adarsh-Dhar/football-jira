import { sessionJobs } from "./sessions/index.ts";
import { sessionPlanJobs } from "./session-plans/index.ts";
import { drillJobs } from "./drills/index.ts";
import { attendanceJobs } from "./attendance/index.ts";
import { trainingGroupJobs } from "./training-groups/index.ts";
import { coachAssignmentJobs } from "./coach-assignments/index.ts";
import { developmentObjectiveJobs } from "./development-objectives/index.ts";
import { trainingProgrammeJobs } from "./training-programmes/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const coachingTrainingJobRegistry = [
  ...sessionJobs,
  ...sessionPlanJobs,
  ...drillJobs,
  ...attendanceJobs,
  ...trainingGroupJobs,
  ...coachAssignmentJobs,
  ...developmentObjectiveJobs,
  ...trainingProgrammeJobs,
  ...maintenanceJobs,
] as const;

export type CoachingTrainingJob =
  (typeof coachingTrainingJobRegistry)[number];

export type CoachingTrainingJobId = CoachingTrainingJob["id"];

export type CoachingTrainingJobTask = CoachingTrainingJob["task"];

export const COACHING_TRAINING_JOB_COUNT =
  coachingTrainingJobRegistry.length;

const jobIds = new Set<string>();

for (const job of coachingTrainingJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate coaching-training job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (COACHING_TRAINING_JOB_COUNT !== 17) {
  throw new Error(
    `Expected 17 coaching-training jobs, found ${COACHING_TRAINING_JOB_COUNT}`,
  );
}

export function getCoachingTrainingJobById(
  id: string,
): CoachingTrainingJob | undefined {
  return coachingTrainingJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getCoachingTrainingJobsByCategory(
  category: CoachingTrainingJob["category"],
): CoachingTrainingJob[] {
  return coachingTrainingJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledCoachingTrainingJobs(): CoachingTrainingJob[] {
  return coachingTrainingJobRegistry.filter(
    (job) => job.enabled,
  );
}
