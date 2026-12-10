import {
  nutrJobRegistry,
  NUTR_JOB_COUNT,
  getNutrJobById,
  getNutrJobsByCategory,
  getEnabledNutrJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createNutrJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  NutrJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./nutr-job-handlers.ts";
export * from "./job-helpers.ts";

export interface NutrJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createNutrJobSystem(
  handlers: NutrJobTaskHandlerMap,
  options: NutrJobSystemOptions = {},
) {
  const dispatcher =
    createNutrJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    nutrJobRegistry,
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
      const job = getNutrJobById(jobId);

      if (!job) {
        throw new Error(
          "nutr job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return nutrJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledNutrJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getNutrJobsByCategory
    >[0]) {
      return getNutrJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getNutrJobById(jobId);
    },

    getJobCount() {
      return NUTR_JOB_COUNT;
    },
  };
}
