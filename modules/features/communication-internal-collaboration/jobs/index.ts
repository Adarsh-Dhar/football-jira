import {
  commsJobRegistry,
  COMMS_JOB_COUNT,
  getCommsJobById,
  getCommsJobsByCategory,
  getEnabledCommsJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createCommsJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  CommsJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./comms-job-handlers.ts";
export * from "./job-helpers.ts";

export interface CommsJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createCommsJobSystem(
  handlers: CommsJobTaskHandlerMap,
  options: CommsJobSystemOptions = {},
) {
  const dispatcher =
    createCommsJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    commsJobRegistry,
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
      const job = getCommsJobById(jobId);

      if (!job) {
        throw new Error(
          "comms job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return commsJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledCommsJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getCommsJobsByCategory
    >[0]) {
      return getCommsJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getCommsJobById(jobId);
    },

    getJobCount() {
      return COMMS_JOB_COUNT;
    },
  };
}
