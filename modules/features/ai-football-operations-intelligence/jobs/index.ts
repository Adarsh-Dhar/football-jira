import {
  aiopsJobRegistry,
  AIOPS_JOB_COUNT,
  getAiopsJobById,
  getAiopsJobsByCategory,
  getEnabledAiopsJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createAiopsJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  AiopsJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./aiops-job-handlers.ts";
export * from "./job-helpers.ts";

export interface AiopsJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createAiopsJobSystem(
  handlers: AiopsJobTaskHandlerMap,
  options: AiopsJobSystemOptions = {},
) {
  const dispatcher =
    createAiopsJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    aiopsJobRegistry,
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
      const job = getAiopsJobById(jobId);

      if (!job) {
        throw new Error(
          "aiops job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return aiopsJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledAiopsJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getAiopsJobsByCategory
    >[0]) {
      return getAiopsJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getAiopsJobById(jobId);
    },

    getJobCount() {
      return AIOPS_JOB_COUNT;
    },
  };
}
