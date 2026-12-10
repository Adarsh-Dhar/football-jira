import {
  discJobRegistry,
  DISC_JOB_COUNT,
  getDiscJobById,
  getDiscJobsByCategory,
  getEnabledDiscJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createDiscJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  DiscJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./disc-job-handlers.ts";
export * from "./job-helpers.ts";

export interface DiscJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createDiscJobSystem(
  handlers: DiscJobTaskHandlerMap,
  options: DiscJobSystemOptions = {},
) {
  const dispatcher =
    createDiscJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    discJobRegistry,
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
      const job = getDiscJobById(jobId);

      if (!job) {
        throw new Error(
          "disc job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return discJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledDiscJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getDiscJobsByCategory
    >[0]) {
      return getDiscJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getDiscJobById(jobId);
    },

    getJobCount() {
      return DISC_JOB_COUNT;
    },
  };
}
