import {
  automJobRegistry,
  AUTOM_JOB_COUNT,
  getAutomJobById,
  getAutomJobsByCategory,
  getEnabledAutomJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createAutomJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  AutomJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./autom-job-handlers.ts";
export * from "./job-helpers.ts";

export interface AutomJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createAutomJobSystem(
  handlers: AutomJobTaskHandlerMap,
  options: AutomJobSystemOptions = {},
) {
  const dispatcher =
    createAutomJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    automJobRegistry,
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
      const job = getAutomJobById(jobId);

      if (!job) {
        throw new Error(
          "autom job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return automJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledAutomJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getAutomJobsByCategory
    >[0]) {
      return getAutomJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getAutomJobById(jobId);
    },

    getJobCount() {
      return AUTOM_JOB_COUNT;
    },
  };
}
