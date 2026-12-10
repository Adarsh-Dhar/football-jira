import {
  hrJobRegistry,
  HR_JOB_COUNT,
  getHrJobById,
  getHrJobsByCategory,
  getEnabledHrJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createHrJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  HrJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./hr-job-handlers.ts";
export * from "./job-helpers.ts";

export interface HrJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createHrJobSystem(
  handlers: HrJobTaskHandlerMap,
  options: HrJobSystemOptions = {},
) {
  const dispatcher =
    createHrJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    hrJobRegistry,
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
      const job = getHrJobById(jobId);

      if (!job) {
        throw new Error(
          "hr job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return hrJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledHrJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getHrJobsByCategory
    >[0]) {
      return getHrJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getHrJobById(jobId);
    },

    getJobCount() {
      return HR_JOB_COUNT;
    },
  };
}
