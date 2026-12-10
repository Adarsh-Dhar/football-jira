import {
  cultureJobRegistry,
  CULTURE_JOB_COUNT,
  getCultureJobById,
  getCultureJobsByCategory,
  getEnabledCultureJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createCultureJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  CultureJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./culture-job-handlers.ts";
export * from "./job-helpers.ts";

export interface CultureJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createCultureJobSystem(
  handlers: CultureJobTaskHandlerMap,
  options: CultureJobSystemOptions = {},
) {
  const dispatcher =
    createCultureJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    cultureJobRegistry,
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
      const job = getCultureJobById(jobId);

      if (!job) {
        throw new Error(
          "culture job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return cultureJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledCultureJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getCultureJobsByCategory
    >[0]) {
      return getCultureJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getCultureJobById(jobId);
    },

    getJobCount() {
      return CULTURE_JOB_COUNT;
    },
  };
}
