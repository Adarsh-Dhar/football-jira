import {
  mktgJobRegistry,
  MKTG_JOB_COUNT,
  getMktgJobById,
  getMktgJobsByCategory,
  getEnabledMktgJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createMktgJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  MktgJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./mktg-job-handlers.ts";
export * from "./job-helpers.ts";

export interface MktgJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createMktgJobSystem(
  handlers: MktgJobTaskHandlerMap,
  options: MktgJobSystemOptions = {},
) {
  const dispatcher =
    createMktgJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    mktgJobRegistry,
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
      const job = getMktgJobById(jobId);

      if (!job) {
        throw new Error(
          "mktg job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return mktgJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledMktgJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getMktgJobsByCategory
    >[0]) {
      return getMktgJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getMktgJobById(jobId);
    },

    getJobCount() {
      return MKTG_JOB_COUNT;
    },
  };
}
