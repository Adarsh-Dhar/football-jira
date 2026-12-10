import {
  sopJobRegistry,
  SOP_JOB_COUNT,
  getSopJobById,
  getSopJobsByCategory,
  getEnabledSopJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createSopJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  SopJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./sop-job-handlers.ts";
export * from "./job-helpers.ts";

export interface SopJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createSopJobSystem(
  handlers: SopJobTaskHandlerMap,
  options: SopJobSystemOptions = {},
) {
  const dispatcher =
    createSopJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    sopJobRegistry,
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
      const job = getSopJobById(jobId);

      if (!job) {
        throw new Error(
          "sop job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return sopJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledSopJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getSopJobsByCategory
    >[0]) {
      return getSopJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getSopJobById(jobId);
    },

    getJobCount() {
      return SOP_JOB_COUNT;
    },
  };
}
