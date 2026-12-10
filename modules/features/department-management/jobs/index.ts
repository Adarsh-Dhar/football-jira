import {
  departmentManagementJobRegistry,
  DEPARTMENT_MANAGEMENT_JOB_COUNT,
  getDepartmentManagementJobById,
  getDepartmentManagementJobsByCategory,
  getEnabledDepartmentManagementJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import { createDepartmentManagementJobTaskDispatcher } from "./job-task-dispatcher.ts";

import type {
  DepartmentManagementJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./department-management-job-handlers.ts";

export interface DepartmentManagementJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createDepartmentManagementJobSystem(
  handlers: DepartmentManagementJobTaskHandlerMap,
  options: DepartmentManagementJobSystemOptions = {},
) {
  const dispatcher =
    createDepartmentManagementJobTaskDispatcher(handlers);

  const runner = new JobRunner(dispatcher, {
    logger: options.logger,
    retryDelayMs: options.retryDelayMs,
  });

  const scheduler = new JobScheduler(
    runner,
    departmentManagementJobRegistry,
    {
      logger: options.logger,
      pollingIntervalMs: options.pollingIntervalMs,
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
      const job = getDepartmentManagementJobById(jobId);

      if (!job) {
        throw new Error(
          `Department-management job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return departmentManagementJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledDepartmentManagementJobs();
    },

    getJobsByCategory(
      category: Parameters<
        typeof getDepartmentManagementJobsByCategory
      >[0],
    ) {
      return getDepartmentManagementJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getDepartmentManagementJobById(jobId);
    },

    getJobCount() {
      return DEPARTMENT_MANAGEMENT_JOB_COUNT;
    },
  };
}
