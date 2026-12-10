import {
  squadJobRegistry,
  SQUAD_JOB_COUNT,
  getSquadJobById,
  getSquadJobsByCategory,
  getEnabledSquadJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createSquadJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  SquadJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./squad-job-handlers.ts";
export * from "./job-helpers.ts";

export interface SquadJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createSquadJobSystem(
  handlers: SquadJobTaskHandlerMap,
  options: SquadJobSystemOptions = {},
) {
  const dispatcher =
    createSquadJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    squadJobRegistry,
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
      const job = getSquadJobById(jobId);

      if (!job) {
        throw new Error(
          `Squad job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return squadJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledSquadJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getSquadJobsByCategory
    >[0]) {
      return getSquadJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getSquadJobById(jobId);
    },

    getJobCount() {
      return SQUAD_JOB_COUNT;
    },
  };
}
