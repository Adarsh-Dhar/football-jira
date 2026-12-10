import {
  ctrJobRegistry,
  CTR_JOB_COUNT,
  getCtrJobById,
  getCtrJobsByCategory,
  getEnabledCtrJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createCtrJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  CtrJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./ctr-job-handlers.ts";
export * from "./job-helpers.ts";

export interface CtrJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createCtrJobSystem(
  handlers: CtrJobTaskHandlerMap,
  options: CtrJobSystemOptions = {},
) {
  const dispatcher =
    createCtrJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    ctrJobRegistry,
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
      const job = getCtrJobById(jobId);

      if (!job) {
        throw new Error(
          `Ctr job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return ctrJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledCtrJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getCtrJobsByCategory
    >[0]) {
      return getCtrJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getCtrJobById(jobId);
    },

    getJobCount() {
      return CTR_JOB_COUNT;
    },
  };
}
