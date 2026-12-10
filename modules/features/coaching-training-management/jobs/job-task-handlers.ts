import type { CoachingTrainingJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type CoachingTrainingJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type CoachingTrainingJobTaskHandlerMap = Partial<
  Record<CoachingTrainingJobTask, CoachingTrainingJobTaskHandler>
>;
