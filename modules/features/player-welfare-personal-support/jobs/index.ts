import {
  welfJobRegistry,
  WELF_JOB_COUNT,
  getWelfJobById,
  getWelfJobsByCategory,
  getEnabledWelfJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createWelfJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  WelfJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./welf-job-handlers.ts";
export * from "./job-helpers.ts";

export interface WelfJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createWelfJobSystem(
  handlers: WelfJobTaskHandlerMap,
  options: WelfJobSystemOptions = {},
) {
  const dispatcher =
    createWelfJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    welfJobRegistry,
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
      const job = getWelfJobById(jobId);

      if (!job) {
        throw new Error(
          "welf job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return welfJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledWelfJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getWelfJobsByCategory
    >[0]) {
      return getWelfJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getWelfJobById(jobId);
    },

    getJobCount() {
      return WELF_JOB_COUNT;
    },
  };
}
