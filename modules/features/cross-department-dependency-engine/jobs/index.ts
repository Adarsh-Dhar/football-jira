import {
  dependencyEngineJobRegistry,
  DEPENDENCY_ENGINE_JOB_COUNT,
  getDependencyEngineJobById,
  getDependencyEngineJobsByCategory,
  getEnabledDependencyEngineJobs,
} from "./job-registry.ts";

import {
  JobRunner,
} from "./job-runner.ts";

import {
  JobScheduler,
} from "./job-scheduler.ts";

import {
  createDependencyEngineJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  DependencyEngineJobTaskHandlerMap,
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
export * from "./dependency-engine-job-handlers.ts";

export interface DependencyEngineJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createDependencyEngineJobSystem(
  handlers: DependencyEngineJobTaskHandlerMap,
  options: DependencyEngineJobSystemOptions = {},
) {
  const dispatcher =
    createDependencyEngineJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    dependencyEngineJobRegistry,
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
      const job = getDependencyEngineJobById(jobId);

      if (!job) {
        throw new Error(
          `Dependency-engine job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return dependencyEngineJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledDependencyEngineJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getDependencyEngineJobsByCategory
    >[0]) {
      return getDependencyEngineJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getDependencyEngineJobById(jobId);
    },

    getJobCount() {
      return DEPENDENCY_ENGINE_JOB_COUNT;
    },
  };
}
