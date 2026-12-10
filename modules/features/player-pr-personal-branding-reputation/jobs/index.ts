import {
  pprJobRegistry,
  PPR_JOB_COUNT,
  getPprJobById,
  getPprJobsByCategory,
  getEnabledPprJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createPprJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  PprJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./ppr-job-handlers.ts";
export * from "./job-helpers.ts";

export interface PprJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createPprJobSystem(
  handlers: PprJobTaskHandlerMap,
  options: PprJobSystemOptions = {},
) {
  const dispatcher =
    createPprJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    pprJobRegistry,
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
      const job = getPprJobById(jobId);

      if (!job) {
        throw new Error(
          "ppr job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return pprJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledPprJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getPprJobsByCategory
    >[0]) {
      return getPprJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getPprJobById(jobId);
    },

    getJobCount() {
      return PPR_JOB_COUNT;
    },
  };
}
