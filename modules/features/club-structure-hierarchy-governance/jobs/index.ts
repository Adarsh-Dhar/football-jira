import {
  govJobRegistry,
  GOV_JOB_COUNT,
  getGovJobById,
  getGovJobsByCategory,
  getEnabledGovJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createGovJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  GovJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./gov-job-handlers.ts";
export * from "./job-helpers.ts";

export interface GovJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createGovJobSystem(
  handlers: GovJobTaskHandlerMap,
  options: GovJobSystemOptions = {},
) {
  const dispatcher =
    createGovJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    govJobRegistry,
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
      const job = getGovJobById(jobId);

      if (!job) {
        throw new Error(
          "gov job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return govJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledGovJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getGovJobsByCategory
    >[0]) {
      return getGovJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getGovJobById(jobId);
    },

    getJobCount() {
      return GOV_JOB_COUNT;
    },
  };
}
