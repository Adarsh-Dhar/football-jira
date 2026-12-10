import {
  ceventJobRegistry,
  CEVENT_JOB_COUNT,
  getCeventJobById,
  getCeventJobsByCategory,
  getEnabledCeventJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createCeventJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  CeventJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./cevent-job-handlers.ts";
export * from "./job-helpers.ts";

export interface CeventJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createCeventJobSystem(
  handlers: CeventJobTaskHandlerMap,
  options: CeventJobSystemOptions = {},
) {
  const dispatcher =
    createCeventJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    ceventJobRegistry,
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
      const job = getCeventJobById(jobId);

      if (!job) {
        throw new Error(
          "cevent job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return ceventJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledCeventJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getCeventJobsByCategory
    >[0]) {
      return getCeventJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getCeventJobById(jobId);
    },

    getJobCount() {
      return CEVENT_JOB_COUNT;
    },
  };
}
