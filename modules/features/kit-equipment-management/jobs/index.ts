import {
  kitJobRegistry,
  KIT_JOB_COUNT,
  getKitJobById,
  getKitJobsByCategory,
  getEnabledKitJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createKitJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  KitJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./kit-job-handlers.ts";
export * from "./job-helpers.ts";

export interface KitJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createKitJobSystem(
  handlers: KitJobTaskHandlerMap,
  options: KitJobSystemOptions = {},
) {
  const dispatcher =
    createKitJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    kitJobRegistry,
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
      const job = getKitJobById(jobId);

      if (!job) {
        throw new Error(
          "kit job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return kitJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledKitJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getKitJobsByCategory
    >[0]) {
      return getKitJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getKitJobById(jobId);
    },

    getJobCount() {
      return KIT_JOB_COUNT;
    },
  };
}
