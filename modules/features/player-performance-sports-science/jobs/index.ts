import {
  perfSportsScienceJobRegistry,
  PERF_SPORTS_SCIENCE_JOB_COUNT,
  getPerfSportsScienceJobById,
  getPerfSportsScienceJobsByCategory,
  getEnabledPerfSportsScienceJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createPerfSportsScienceJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  PerfSportsScienceJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./perf-sports-science-job-handlers.ts";
export * from "./job-helpers.ts";

export interface PerfSportsScienceJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createPerfSportsScienceJobSystem(
  handlers: PerfSportsScienceJobTaskHandlerMap,
  options: PerfSportsScienceJobSystemOptions = {},
) {
  const dispatcher =
    createPerfSportsScienceJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    perfSportsScienceJobRegistry,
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
      const job = getPerfSportsScienceJobById(jobId);

      if (!job) {
        throw new Error(
          `Perf-sports-science job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return perfSportsScienceJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledPerfSportsScienceJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getPerfSportsScienceJobsByCategory
    >[0]) {
      return getPerfSportsScienceJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getPerfSportsScienceJobById(jobId);
    },

    getJobCount() {
      return PERF_SPORTS_SCIENCE_JOB_COUNT;
    },
  };
}
