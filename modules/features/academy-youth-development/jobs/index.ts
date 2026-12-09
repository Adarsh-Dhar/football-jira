import {
  academyJobRegistry,
  ACADEMY_JOB_COUNT,
  getAcademyJobById,
  getAcademyJobsByCategory,
  getEnabledAcademyJobs,
} from "./job-registry.ts";

import {
  JobRunner,
} from "./job-runner.ts";

import {
  JobScheduler,
} from "./job-scheduler.ts";

import {
  createAcademyJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  AcademyJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type {
  JobLogger,
} from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./academy-job-handlers.ts";

export interface AcademyJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createAcademyJobSystem(
  handlers: AcademyJobTaskHandlerMap,
  options: AcademyJobSystemOptions = {},
) {
  const dispatcher =
    createAcademyJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    academyJobRegistry,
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
      const job = getAcademyJobById(jobId);

      if (!job) {
        throw new Error(
          `Academy job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return academyJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledAcademyJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getAcademyJobsByCategory
    >[0]) {
      return getAcademyJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getAcademyJobById(jobId);
    },

    getJobCount() {
      return ACADEMY_JOB_COUNT;
    },
  };
}
