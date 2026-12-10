import {
  medicalPerformanceJobRegistry,
  MEDICAL_PERFORMANCE_JOB_COUNT,
  getMedicalPerformanceJobById,
  getMedicalPerformanceJobsByCategory,
  getEnabledMedicalPerformanceJobs,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import { JobScheduler } from "./job-scheduler.ts";

import {
  createMedicalPerformanceJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  MedicalPerformanceJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type { JobLogger } from "./job.types.ts";

export * from "./job.types.ts";
export * from "./job-registry.ts";
export * from "./job-runner.ts";
export * from "./job-scheduler.ts";
export * from "./job-task-dispatcher.ts";
export * from "./job-task-handlers.ts";
export * from "./medical-performance-job-handlers.ts";
export * from "./job-helpers.ts";

export interface MedicalPerformanceJobSystemOptions {
  logger?: JobLogger;
  pollingIntervalMs?: number;
  retryDelayMs?: number;
}

export function createMedicalPerformanceJobSystem(
  handlers: MedicalPerformanceJobTaskHandlerMap,
  options: MedicalPerformanceJobSystemOptions = {},
) {
  const dispatcher =
    createMedicalPerformanceJobTaskDispatcher(handlers);

  const runner = new JobRunner(
    dispatcher,
    {
      logger: options.logger,
      retryDelayMs: options.retryDelayMs,
    },
  );

  const scheduler = new JobScheduler(
    runner,
    medicalPerformanceJobRegistry,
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
      const job = getMedicalPerformanceJobById(jobId);

      if (!job) {
        throw new Error(
          `Medical-performance job not found: ${jobId}`,
        );
      }

      return runner.run(job);
    },

    getAllJobs() {
      return medicalPerformanceJobRegistry;
    },

    getEnabledJobs() {
      return getEnabledMedicalPerformanceJobs();
    },

    getJobsByCategory(category: Parameters<
      typeof getMedicalPerformanceJobsByCategory
    >[0]) {
      return getMedicalPerformanceJobsByCategory(category);
    },

    getJob(jobId: string) {
      return getMedicalPerformanceJobById(jobId);
    },

    getJobCount() {
      return MEDICAL_PERFORMANCE_JOB_COUNT;
    },
  };
}
