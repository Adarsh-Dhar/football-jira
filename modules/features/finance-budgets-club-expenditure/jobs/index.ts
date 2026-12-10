import {
  finJobRegistry,
  FIN_JOB_COUNT,
  getFinJobById,
  getFinJobsByCategory,
  getEnabledFinJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createFinJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  FinJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./fin-job-handlers.ts";
export * from "./job-helpers.ts";

export interface FinJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createFinJobSystem(
  handlers: FinJobTaskHandlerMap,
  options: FinJobSystemOptions = {},
) {
  const dispatcher =
    createFinJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    finJobRegistry,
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
      const job = getFinJobById(jobId);

      if (!job) {
        throw new Error(
          "fin job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return finJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledFinJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getFinJobsByCategory
    >[0]) {
      return getFinJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getFinJobById(jobId);
    },

    getJobCount() {
      return FIN_JOB_COUNT;
    },
  };
}
