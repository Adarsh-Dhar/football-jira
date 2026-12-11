// Central scheduled-job runner.
//
// Every module's JobScheduler fires runner.run(job) with no tenant
// context, so under row-level security each job sees zero rows. This
// scheduler runs every registered job once per club inside
// runWithClubContext(), which is what app.club_id / the RLS policies
// need. It replaces calling start() on the per-module job systems.
//
// Club id comes from CLUB_ID. There is no app-level way to read the
// clubs table - it is RLS-protected even for its owner - so the
// tenant id is configuration. In non-production it defaults to
// DEV_CLUB_ID so `npm run dev` works out of the box.
import { runWithClubContext } from "./shared/database/context.ts";
import { DEV_CLUB_ID } from "./dev-auth.ts";

export interface ScheduledJobDefinition {
  id: string;
  enabled: boolean;
  runOnStart: boolean;
  intervalMs: number;
}

export interface ScheduledJobSystem {
  getAllJobs(): ReadonlyArray<ScheduledJobDefinition>;
  runNow(jobId: string): Promise<{ status: string; error?: string }>;
}

export interface JobLogger {
  info(message: string, metadata?: Record<string, unknown>): void;
  warn(message: string, metadata?: Record<string, unknown>): void;
  error(message: string, metadata?: Record<string, unknown>): void;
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

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function scheduledClubIds(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const id = env.CLUB_ID ?? (env.NODE_ENV === "production" ? "" : DEV_CLUB_ID);
  return UUID_RE.test(id) ? [id] : [];
}

export class ClubJobScheduler {
  private timer: ReturnType<typeof setInterval> | undefined;
  private ticking = false;
  private readonly nextRunAt = new Map<string, number>();
  private readonly logger: JobLogger;
  private readonly pollingIntervalMs: number;

  constructor(
    private readonly systems: ReadonlyMap<string, ScheduledJobSystem>,
    private readonly clubIds: readonly string[],
    options: { pollingIntervalMs?: number; logger?: JobLogger } = {},
  ) {
    this.logger = options.logger ?? defaultLogger;
    this.pollingIntervalMs = options.pollingIntervalMs ?? 1_000;
    if (this.pollingIntervalMs < 100) {
      throw new Error(
        "Scheduler polling interval must be at least 100ms",
      );
    }
  }

  start(): void {
    if (this.timer) return;
    if (this.clubIds.length === 0) {
      this.logger.error(
        "Club job scheduler not started: no club id configured (set CLUB_ID)",
      );
      return;
    }

    const now = Date.now();
    let enabled = 0;
    for (const [module, system] of this.systems) {
      for (const job of system.getAllJobs()) {
        if (!job.enabled) continue;
        enabled += 1;
        this.nextRunAt.set(
          this.key(module, job.id),
          job.runOnStart ? now : now + job.intervalMs,
        );
      }
    }

    this.timer = setInterval(() => {
      void this.tick();
    }, this.pollingIntervalMs);
    this.timer.unref?.();

    this.logger.info("Club job scheduler started", {
      modules: this.systems.size,
      enabledJobs: enabled,
      clubs: this.clubIds.length,
    });

    void this.tick();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
    this.nextRunAt.clear();
    this.logger.info("Club job scheduler stopped");
  }

  isRunning(): boolean {
    return Boolean(this.timer);
  }

  private key(module: string, jobId: string): string {
    return `${module}${jobId}`;
  }

  private async tick(): Promise<void> {
    if (this.ticking) return;
    this.ticking = true;
    try {
      const now = Date.now();
      const due: Array<{
        module: string;
        system: ScheduledJobSystem;
        job: ScheduledJobDefinition;
      }> = [];

      for (const [module, system] of this.systems) {
        for (const job of system.getAllJobs()) {
          if (!job.enabled) continue;
          const k = this.key(module, job.id);
          const next = this.nextRunAt.get(k);
          if (next !== undefined && now >= next) {
            this.nextRunAt.set(k, now + job.intervalMs);
            due.push({ module, system, job });
          }
        }
      }

      // One job at a time per (module, job): runner.run() skips jobs
      // that are already active, and each club's run must finish
      // before the next starts.
      for (const { module, system, job } of due) {
        void this.runForClubs(module, system, job).catch(
          (error: unknown) => {
            this.logger.error("Unexpected club job scheduler error", {
              module,
              jobId: job.id,
              error:
                error instanceof Error ? error.message : String(error),
            });
          },
        );
      }
    } finally {
      this.ticking = false;
    }
  }

  private async runForClubs(
    module: string,
    system: ScheduledJobSystem,
    job: ScheduledJobDefinition,
  ): Promise<void> {
    for (const clubId of this.clubIds) {
      try {
        const result = await runWithClubContext(clubId, () =>
          system.runNow(job.id),
        );
        if (result.status === "failed") {
          this.logger.error("Scheduled job failed", {
            module,
            jobId: job.id,
            clubId,
            error: result.error,
          });
        }
      } catch (error) {
        this.logger.error("Scheduled job threw", {
          module,
          jobId: job.id,
          clubId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }
}
