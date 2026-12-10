import {
  mdayJobRegistry,
  MDAY_JOB_COUNT,
  getMdayJobById,
  getMdayJobsByCategory,
  getEnabledMdayJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createMdayJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  MdayJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./mday-job-handlers.ts";
export * from "./job-helpers.ts";

export interface MdayJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createMdayJobSystem(
  handlers: MdayJobTaskHandlerMap,
  options: MdayJobSystemOptions = {},
) {
  const dispatcher =
    createMdayJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    mdayJobRegistry,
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
      const job = getMdayJobById(jobId);

      if (!job) {
        throw new Error(
          "mday job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return mdayJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledMdayJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getMdayJobsByCategory
    >[0]) {
      return getMdayJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getMdayJobById(jobId);
    },

    getJobCount() {
      return MDAY_JOB_COUNT;
    },
  };
}
