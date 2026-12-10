import {
  recruitJobRegistry,
  RECRUIT_JOB_COUNT,
  getRecruitJobById,
  getRecruitJobsByCategory,
  getEnabledRecruitJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createRecruitJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  RecruitJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./recruit-job-handlers.ts";
export * from "./job-helpers.ts";

export interface RecruitJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createRecruitJobSystem(
  handlers: RecruitJobTaskHandlerMap,
  options: RecruitJobSystemOptions = {},
) {
  const dispatcher =
    createRecruitJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    recruitJobRegistry,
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
      const job = getRecruitJobById(jobId);

      if (!job) {
        throw new Error(
          "recruit job not found: ${jobId}",
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return recruitJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledRecruitJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getRecruitJobsByCategory
    >[0]) {
      return getRecruitJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getRecruitJobById(jobId);
    },

    getJobCount() {
      return RECRUIT_JOB_COUNT;
    },
  };
}
