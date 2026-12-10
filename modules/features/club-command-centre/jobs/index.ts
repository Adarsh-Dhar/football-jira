import {
  commandCentreJobRegistry,
  CMD_JOB_COUNT,
  getCommandCentreJobById,
  getCommandCentreJobsByCategory,
  getEnabledCommandCentreJobs,
} from "./job-registry.ts";

import {
  JobRunner,
} from "./job-runner.ts";

import {
  JobScheduler,
} from "./job-scheduler.ts";

import {
  createCommandCentreJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  CommandCentreJobTaskHandlerMap,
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
export * from "./cmd-job-handlers.ts";

export interface CommandCentreJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createClubCommandCentreJobSystem(
  handlers: CommandCentreJobTaskHandlerMap,
  options: CommandCentreJobSystemOptions = {},
) {
  const dispatcher =
    createCommandCentreJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    commandCentreJobRegistry,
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
      const job = getCommandCentreJobById(jobId);

      if (!job) {
        throw new Error(
          `Club-command-centre job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return commandCentreJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledCommandCentreJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getCommandCentreJobsByCategory
    >[0]) {
      return getCommandCentreJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getCommandCentreJobById(jobId);
    },

    getJobCount() {
      return CMD_JOB_COUNT;
    },
  };
}
