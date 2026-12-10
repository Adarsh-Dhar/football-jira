import {
  coachingTrainingJobRegistry,
  COACHING_TRAINING_JOB_COUNT,
  getCoachingTrainingJobById,
  getCoachingTrainingJobsByCategory,
  getEnabledCoachingTrainingJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createCoachingTrainingJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  CoachingTrainingJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./coaching-training-job-handlers.ts";
export * from "./job-helpers.ts";

export interface CoachingTrainingJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createCoachingTrainingJobSystem(
  handlers: CoachingTrainingJobTaskHandlerMap,
  options: CoachingTrainingJobSystemOptions = {},
) {
  const dispatcher =
    createCoachingTrainingJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    coachingTrainingJobRegistry,
    {
      logger: options.logger,
      pollingIntervalMs:
        options.pollingIntervalMs,
    },
  );

  return {
    start() {
      scheduler.start();
    },

    stop() {
      scheduler.stop();
    },

    isRunning() {
      return scheduler.isRunning();
    },

    async runNow(jobId: string) {
      const job = getCoachingTrainingJobById(jobId);

      if (!job) {
        throw new Error(
          `Coaching-training job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return coachingTrainingJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledCoachingTrainingJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getCoachingTrainingJobsByCategory
    >[0]) {
      return getCoachingTrainingJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getCoachingTrainingJobById(jobId);
    },

    getJobCount() {
      return COACHING_TRAINING_JOB_COUNT;
    },
  };
}
