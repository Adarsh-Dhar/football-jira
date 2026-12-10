import {
  mediaJobRegistry,
  MEDIA_JOB_COUNT,
  getMediaJobById,
  getMediaJobsByCategory,
  getEnabledMediaJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createMediaJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  MediaJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./media-job-handlers.ts";
export * from "./job-helpers.ts";

export interface MediaJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createMediaJobSystem(
  handlers: MediaJobTaskHandlerMap,
  options: MediaJobSystemOptions = {},
) {
  const dispatcher =
    createMediaJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    mediaJobRegistry,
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
      const job = getMediaJobById(jobId);

      if (!job) {
        throw new Error(
          "media job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return mediaJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledMediaJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getMediaJobsByCategory
    >[0]) {
      return getMediaJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getMediaJobById(jobId);
    },

    getJobCount() {
      return MEDIA_JOB_COUNT;
    },
  };
}
