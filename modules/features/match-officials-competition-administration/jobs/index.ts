import {
  compJobRegistry,
  COMP_JOB_COUNT,
  getCompJobById,
  getCompJobsByCategory,
  getEnabledCompJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createCompJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  CompJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./comp-job-handlers.ts";
export * from "./job-helpers.ts";

export interface CompJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createCompJobSystem(
  handlers: CompJobTaskHandlerMap,
  options: CompJobSystemOptions = {},
) {
  const dispatcher =
    createCompJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    compJobRegistry,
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
      const job = getCompJobById(jobId);

      if (!job) {
        throw new Error(
          "comp job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return compJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledCompJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getCompJobsByCategory
    >[0]) {
      return getCompJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getCompJobById(jobId);
    },

    getJobCount() {
      return COMP_JOB_COUNT;
    },
  };
}
