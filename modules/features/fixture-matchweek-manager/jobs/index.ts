import {
  fixtureMatchweekJobRegistry,
  FIXTURE_MATCHWEEK_JOB_COUNT,
  getFixtureMatchweekJobById,
  getFixtureMatchweekJobsByCategory,
  getEnabledFixtureMatchweekJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createFixtureMatchweekJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  FixtureMatchweekJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./fixture-matchweek-job-handlers.ts";
export * from "./job-helpers.ts";

export interface FixtureMatchweekJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createFixtureMatchweekJobSystem(
  handlers: FixtureMatchweekJobTaskHandlerMap,
  options: FixtureMatchweekJobSystemOptions = {},
) {
  const dispatcher =
    createFixtureMatchweekJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    fixtureMatchweekJobRegistry,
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
      const job = getFixtureMatchweekJobById(jobId);

      if (!job) {
        throw new Error(
          `Fixture-matchweek job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return fixtureMatchweekJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledFixtureMatchweekJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getFixtureMatchweekJobsByCategory
    >[0]) {
      return getFixtureMatchweekJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getFixtureMatchweekJobById(jobId);
    },

    getJobCount() {
      return FIXTURE_MATCHWEEK_JOB_COUNT;
    },
  };
}
