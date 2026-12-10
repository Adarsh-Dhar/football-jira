import {
  ethicsJobRegistry,
  ETHICS_JOB_COUNT,
  getEthicsJobById,
  getEthicsJobsByCategory,
  getEnabledEthicsJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createEthicsJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  EthicsJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./ethics-job-handlers.ts";
export * from "./job-helpers.ts";

export interface EthicsJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createEthicsJobSystem(
  handlers: EthicsJobTaskHandlerMap,
  options: EthicsJobSystemOptions = {},
) {
  const dispatcher =
    createEthicsJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    ethicsJobRegistry,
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
      const job = getEthicsJobById(jobId);

      if (!job) {
        throw new Error(
          "ethics job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return ethicsJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledEthicsJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getEthicsJobsByCategory
    >[0]) {
      return getEthicsJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getEthicsJobById(jobId);
    },

    getJobCount() {
      return ETHICS_JOB_COUNT;
    },
  };
}
