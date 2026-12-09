export type JobCategory =
  | "players"
  | "guardians"
  | "teams"
  | "coaches"
  | "training"
  | "attendance"
  | "development"
  | "trials"
  | "registrations"
  | "contracts"
  | "pathways"
  | "safeguarding"
  | "documents"
  | "events"
  | "notifications"
  | "integrations"
  | "reports"
  | "education"
  | "scholarships"
  | "placements"
  | "fixtures"
  | "maintenance";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;

export interface JobDefinition<TTask extends string = string> {
  id: string;
  category: JobCategory;
  task: TTask;
  description: string;

  // How frequently the scheduler checks this job.
  intervalMs: number;

  enabled: boolean;
  runOnStart: boolean;

  timeoutMs: number;
  maxAttempts: number;
}

export interface DefineJobInput<TTask extends string> {
  id: string;
  category: JobCategory;
  task: TTask;
  description: string;
  intervalMs: number;

  enabled?: boolean;
  runOnStart?: boolean;
  timeoutMs?: number;
  maxAttempts?: number;
}

export function defineAcademyJob<TTask extends string>(
  input: DefineJobInput<TTask>,
): JobDefinition<TTask> {
  if (!input.id.trim()) {
    throw new Error("Job ID cannot be empty");
  }

  if (!input.task.trim()) {
    throw new Error(`Task cannot be empty for ${input.id}`);
  }

  if (
    !Number.isFinite(input.intervalMs) ||
    input.intervalMs <= 0
  ) {
    throw new Error(
      `Invalid interval for job ${input.id}`,
    );
  }

  const timeoutMs = input.timeoutMs ?? 120_000;
  const maxAttempts = input.maxAttempts ?? 1;

  if (timeoutMs <= 0) {
    throw new Error(
      `Invalid timeout for job ${input.id}`,
    );
  }

  if (
    !Number.isInteger(maxAttempts) ||
    maxAttempts < 1
  ) {
    throw new Error(
      `Invalid maxAttempts for job ${input.id}`,
    );
  }

  return {
    ...input,
    enabled: input.enabled ?? true,
    runOnStart: input.runOnStart ?? false,
    timeoutMs,
    maxAttempts,
  };
}

export interface JobLogger {
  info(message: string, metadata?: Record<string, unknown>): void;
  warn(message: string, metadata?: Record<string, unknown>): void;
  error(message: string, metadata?: Record<string, unknown>): void;
}

export interface JobExecutionContext {
  jobId: string;
  task: string;
  runId: string;

  attempt: number;

  scheduledAt: Date;
  startedAt: string;

  signal: AbortSignal;

  logger: JobLogger;
}
