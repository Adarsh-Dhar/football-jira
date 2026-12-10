import {
  relJobRegistry,
  REL_JOB_COUNT,
  getRelJobById,
  getRelJobsByCategory,
  getEnabledRelJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createRelJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  RelJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./rel-job-handlers.ts";
export * from "./job-helpers.ts";

export interface RelJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createRelJobSystem(
  handlers: RelJobTaskHandlerMap,
  options: RelJobSystemOptions = {},
) {
  const dispatcher =
    createRelJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    relJobRegistry,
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
      const job = getRelJobById(jobId);

      if (!job) {
        throw new Error(
          "rel job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return relJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledRelJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getRelJobsByCategory
    >[0]) {
      return getRelJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getRelJobById(jobId);
    },

    getJobCount() {
      return REL_JOB_COUNT;
    },
  };
}
