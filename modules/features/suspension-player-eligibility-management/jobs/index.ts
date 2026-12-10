import {
  eligJobRegistry,
  ELIG_JOB_COUNT,
  getEligJobById,
  getEligJobsByCategory,
  getEnabledEligJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createEligJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  EligJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./eligibility-job-handlers.ts";
export * from "./job-helpers.ts";

export interface EligJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createEligJobSystem(
  handlers: EligJobTaskHandlerMap,
  options: EligJobSystemOptions = {},
) {
  const dispatcher =
    createEligJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    eligJobRegistry,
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
      const job = getEligJobById(jobId);

      if (!job) {
        throw new Error(
          `Elig job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return eligJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledEligJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getEligJobsByCategory
    >[0]) {
      return getEligJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getEligJobById(jobId);
    },

    getJobCount() {
      return ELIG_JOB_COUNT;
    },
  };
}
