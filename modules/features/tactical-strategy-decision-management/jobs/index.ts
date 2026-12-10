import {
  tactJobRegistry,
  TACT_JOB_COUNT,
  getTactJobById,
  getTactJobsByCategory,
  getEnabledTactJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createTactJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  TactJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./tact-job-handlers.ts";
export * from "./job-helpers.ts";

export interface TactJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createTactJobSystem(
  handlers: TactJobTaskHandlerMap,
  options: TactJobSystemOptions = {},
) {
  const dispatcher =
    createTactJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    tactJobRegistry,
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
      const job = getTactJobById(jobId);

      if (!job) {
        throw new Error(
          `Tact job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return tactJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledTactJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getTactJobsByCategory
    >[0]) {
      return getTactJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getTactJobById(jobId);
    },

    getJobCount() {
      return TACT_JOB_COUNT;
    },
  };
}
