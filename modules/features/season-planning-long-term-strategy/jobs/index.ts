import {
  seasonJobRegistry,
  SEASON_JOB_COUNT,
  getSeasonJobById,
  getSeasonJobsByCategory,
  getEnabledSeasonJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createSeasonJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  SeasonJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./season-job-handlers.ts";
export * from "./job-helpers.ts";

export interface SeasonJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createSeasonJobSystem(
  handlers: SeasonJobTaskHandlerMap,
  options: SeasonJobSystemOptions = {},
) {
  const dispatcher =
    createSeasonJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    seasonJobRegistry,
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
      const job = getSeasonJobById(jobId);

      if (!job) {
        throw new Error(
          "season job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return seasonJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledSeasonJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getSeasonJobsByCategory
    >[0]) {
      return getSeasonJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getSeasonJobById(jobId);
    },

    getJobCount() {
      return SEASON_JOB_COUNT;
    },
  };
}
