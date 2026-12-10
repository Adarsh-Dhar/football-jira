import {
  facJobRegistry,
  FAC_JOB_COUNT,
  getFacJobById,
  getFacJobsByCategory,
  getEnabledFacJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createFacJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  FacJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./fac-job-handlers.ts";
export * from "./job-helpers.ts";

export interface FacJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createFacJobSystem(
  handlers: FacJobTaskHandlerMap,
  options: FacJobSystemOptions = {},
) {
  const dispatcher =
    createFacJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    facJobRegistry,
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
      const job = getFacJobById(jobId);

      if (!job) {
        throw new Error(
          "fac job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return facJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledFacJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getFacJobsByCategory
    >[0]) {
      return getFacJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getFacJobById(jobId);
    },

    getJobCount() {
      return FAC_JOB_COUNT;
    },
  };
}
