import {
  injuryManagementJobRegistry,
  INJURY_MANAGEMENT_JOB_COUNT,
  getInjuryManagementJobById,
  getInjuryManagementJobsByCategory,
  getEnabledInjuryManagementJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createInjuryManagementJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  InjuryManagementJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./injury-job-handlers.ts";
export * from "./job-helpers.ts";

export interface InjuryManagementJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createInjuryManagementJobSystem(
  handlers: InjuryManagementJobTaskHandlerMap,
  options: InjuryManagementJobSystemOptions = {},
) {
  const dispatcher =
    createInjuryManagementJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    injuryManagementJobRegistry,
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
      const job = getInjuryManagementJobById(jobId);

      if (!job) {
        throw new Error(
          `Injury-management job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return injuryManagementJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledInjuryManagementJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getInjuryManagementJobsByCategory
    >[0]) {
      return getInjuryManagementJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getInjuryManagementJobById(jobId);
    },

    getJobCount() {
      return INJURY_MANAGEMENT_JOB_COUNT;
    },
  };
}
