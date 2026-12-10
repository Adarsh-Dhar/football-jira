import { randomUUID } from "node:crypto";

import type { DepartmentManagementJob } from "./job-registry.ts";

import type {
  DepartmentManagementJobTaskDispatcher,
} from "./job-task-dispatcher.ts";

import type {
  JobDefinition,
  JobExecutionContext,
  JobLogger,
} from "./job.types.ts";

export type JobRunStatus =
  | "success"
  | "failed"
  | "skipped";

export interface JobRunResult {
  jobId: string;
  runId?: string;
  status: JobRunStatus;
  attempts: number;
  startedAt?: string;
  completedAt: string;
  durationMs: number;
  error?: string;
}

export interface JobRunnerOptions {
  logger?: JobLogger;
  retryDelayMs?: number;
}

const defaultLogger: JobLogger = {
  info(message, metadata) {
    console.info(message, metadata ?? {});
  },

  warn(message, metadata) {
    console.warn(message, metadata ?? {});
  },

  error(message, metadata) {
    console.error(message, metadata ?? {});
  },
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : String(error);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export class JobRunner {
  private readonly activeJobs = new Set<string>();

  private readonly logger: JobLogger;

  private readonly retryDelayMs: number;

  constructor(
    private readonly dispatcher: DepartmentManagementJobTaskDispatcher,
    options: JobRunnerOptions = {},
  ) {
    this.logger = options.logger ?? defaultLogger;

    this.retryDelayMs =
      options.retryDelayMs ?? 1_000;
  }

  isRunning(jobId: string): boolean {
    return this.activeJobs.has(jobId);
  }

  async run(
    job: JobDefinition,
    scheduledAt = new Date(),
  ): Promise<JobRunResult> {
    const completedAt = () => new Date().toISOString();

    if (!job.enabled) {
      return {
        jobId: job.id,
        status: "skipped",
        attempts: 0,
        completedAt: completedAt(),
        durationMs: 0,
        error: "Job is disabled",
      };
    }

    if (this.activeJobs.has(job.id)) {
      this.logger.warn(
        "Department-management job skipped because it is already running",
        { jobId: job.id },
      );

      return {
        jobId: job.id,
        status: "skipped",
        attempts: 0,
        completedAt: completedAt(),
        durationMs: 0,
        error: "Job is already running",
      };
    }

    this.activeJobs.add(job.id);

    const runId = randomUUID();
    const started = Date.now();
    const startedAt = new Date(started).toISOString();

    this.logger.info(
      "Department-management job started",
      {
        jobId: job.id,
        runId,
        task: job.task,
      },
    );

    let attempts = 0;
    let lastError: unknown;

    try {
      while (attempts < job.maxAttempts) {
        attempts += 1;

        const controller = new AbortController();

        let timeoutHandle:
          | ReturnType<typeof setTimeout>
          | undefined;

        const context: JobExecutionContext = {
          jobId: job.id,
          task: job.task,
          runId,
          attempt: attempts,
          scheduledAt,
          startedAt: new Date().toISOString(),
          signal: controller.signal,
          logger: this.logger,
        };

        try {
          const execution = this.dispatcher.execute(
            job.task as DepartmentManagementJob["task"],
            context,
          );

          const timeout = new Promise<never>(
            (_, reject) => {
              timeoutHandle = setTimeout(() => {
                controller.abort();

                reject(
                  new Error(
                    `Job ${job.id} exceeded timeout of ${job.timeoutMs}ms`,
                  ),
                );
              }, job.timeoutMs);
            },
          );

          await Promise.race([
            execution,
            timeout,
          ]);

          this.logger.info(
            "Department-management job completed",
            {
              jobId: job.id,
              runId,
              attempts,
              durationMs: Date.now() - started,
            },
          );

          return {
            jobId: job.id,
            runId,
            status: "success",
            attempts,
            startedAt,
            completedAt: completedAt(),
            durationMs: Date.now() - started,
          };
        } catch (error) {
          lastError = error;

          this.logger.error(
            "Department-management job attempt failed",
            {
              jobId: job.id,
              runId,
              attempt: attempts,
              error: getErrorMessage(error),
            },
          );

          if (attempts >= job.maxAttempts) {
            break;
          }

          await sleep(
            this.retryDelayMs * 2 ** (attempts - 1),
          );
        } finally {
          if (timeoutHandle) {
            clearTimeout(timeoutHandle);
          }
        }
      }

      return {
        jobId: job.id,
        runId,
        status: "failed",
        attempts,
        startedAt,
        completedAt: completedAt(),
        durationMs: Date.now() - started,
        error: getErrorMessage(lastError),
      };
    } finally {
      this.activeJobs.delete(job.id);
    }
  }
}
