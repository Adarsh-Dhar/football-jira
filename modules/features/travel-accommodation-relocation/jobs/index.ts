import {
  accomJobRegistry,
  ACCOM_JOB_COUNT,
  getAccomJobById,
  getAccomJobsByCategory,
  getEnabledAccomJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createAccomJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  AccomJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./accom-job-handlers.ts";
export * from "./job-helpers.ts";

export interface AccomJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createAccomJobSystem(
  handlers: AccomJobTaskHandlerMap,
  options: AccomJobSystemOptions = {},
) {
  const dispatcher =
    createAccomJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    accomJobRegistry,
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
      const job = getAccomJobById(jobId);

      if (!job) {
        throw new Error(
          "accom job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return accomJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledAccomJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getAccomJobsByCategory
    >[0]) {
      return getAccomJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getAccomJobById(jobId);
    },

    getJobCount() {
      return ACCOM_JOB_COUNT;
    },
  };
}
