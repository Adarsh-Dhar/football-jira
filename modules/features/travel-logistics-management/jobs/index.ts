import {
  logiJobRegistry,
  LOGI_JOB_COUNT,
  getLogiJobById,
  getLogiJobsByCategory,
  getEnabledLogiJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createLogiJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  LogiJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./logi-job-handlers.ts";
export * from "./job-helpers.ts";

export interface LogiJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createLogiJobSystem(
  handlers: LogiJobTaskHandlerMap,
  options: LogiJobSystemOptions = {},
) {
  const dispatcher =
    createLogiJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    logiJobRegistry,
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
      const job = getLogiJobById(jobId);

      if (!job) {
        throw new Error(
          "logi job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return logiJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledLogiJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getLogiJobsByCategory
    >[0]) {
      return getLogiJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getLogiJobById(jobId);
    },

    getJobCount() {
      return LOGI_JOB_COUNT;
    },
  };
}
