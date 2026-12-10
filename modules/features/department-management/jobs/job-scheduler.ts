import type { DepartmentManagementJob } from "./job-registry.ts";

import {
  departmentManagementJobRegistry,
  getDepartmentManagementJobById,
} from "./job-registry.ts";

import { JobRunner } from "./job-runner.ts";

import type { JobLogger } from "./job.types.ts";

export interface JobSchedulerOptions {
  pollingIntervalMs?: number;
  logger?: JobLogger;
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

export class JobScheduler {
  private timer:
    | ReturnType<typeof setInterval>
    | undefined;

  private readonly nextRunAt = new Map<
    string,
    number
  >();

  private ticking = false;

  private readonly logger: JobLogger;

  private readonly pollingIntervalMs: number;

  constructor(
    private readonly runner: JobRunner,
    private readonly jobs: readonly DepartmentManagementJob[] =
      departmentManagementJobRegistry,
    options: JobSchedulerOptions = {},
  ) {
    this.logger = options.logger ?? defaultLogger;

    this.pollingIntervalMs =
      options.pollingIntervalMs ?? 1_000;

    if (this.pollingIntervalMs < 100) {
      throw new Error(
        "Scheduler polling interval must be at least 100ms",
      );
    }
  }

  start(): void {
    if (this.timer) {
      return;
    }

    const now = Date.now();

    for (const job of this.jobs) {
      if (!job.enabled) {
        continue;
      }

      this.nextRunAt.set(
        job.id,
        job.runOnStart
          ? now
          : now + job.intervalMs,
      );
    }

    this.timer = setInterval(() => {
      void this.tick();
    }, this.pollingIntervalMs);

    this.logger.info(
      "Department-management job scheduler started",
      {
        totalJobs: this.jobs.length,
        enabledJobs: this.jobs.filter(
          (job) => job.enabled,
        ).length,
      },
    );

    void this.tick();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }

    this.nextRunAt.clear();

    this.logger.info(
      "Department-management job scheduler stopped",
    );
  }

  isRunning(): boolean {
    return Boolean(this.timer);
  }

  async runNow(
    jobId: string,
  ) {
    const job = getDepartmentManagementJobById(jobId);

    if (!job) {
      throw new Error(
        `Department-management job not found: ${jobId}`,
      );
    }

    return this.runner.run(job);
  }

  private async tick(): Promise<void> {
    if (this.ticking) {
      return;
    }

    this.ticking = true;

    try {
      const now = Date.now();

      const dueJobs = this.jobs.filter((job) => {
        if (!job.enabled) {
          return false;
        }

        const nextRun = this.nextRunAt.get(job.id);

        return nextRun !== undefined && now >= nextRun;
      });

      for (const job of dueJobs) {
        const scheduledTime =
          this.nextRunAt.get(job.id) ?? now;

        // Move the next run forward before starting
        // so another scheduler tick cannot start it again.
        this.nextRunAt.set(
          job.id,
          now + job.intervalMs,
        );

        void this.runner
          .run(job, new Date(scheduledTime))
          .then((result) => {
            if (result.status === "failed") {
              this.logger.error(
                "Scheduled department-management job failed",
                {
                  jobId: job.id,
                  error: result.error,
                },
              );
            }
          })
          .catch((error: unknown) => {
            this.logger.error(
              "Unexpected scheduler error",
              {
                jobId: job.id,
                error:
                  error instanceof Error
                    ? error.message
                    : String(error),
              },
            );
          });
      }
    } finally {
      this.ticking = false;
    }
  }
}
