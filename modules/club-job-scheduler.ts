// Central scheduled-job runner.
//
// Every module's JobScheduler fires runner.run(job) with no tenant
// context, so under row-level security each job sees zero rows. This
// scheduler runs every registered job once per club inside
// runWithClubContext(), which is what app.club_id / the RLS policies
// need. It replaces calling start() on the per-module job systems.
//
// Clubs come from two sources, merged on EVERY run so a club linked
// after startup is picked up without a restart:
//   1. configuration: CLUB_IDS (comma/space separated) and/or CLUB_ID;
//   2. the control-plane table platform_forge_user_access (every club
//      that has at least one active member), via a resolver supplied
//      by the caller. The clubs table itself is RLS-protected, so it
//      cannot be listed directly.
// In non-production the configured set defaults to DEV_CLUB_ID so
// `npm run dev` works out of the box. Each club runs independently:
// a failure in one club never prevents the others from running.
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

/** Parses a comma/whitespace separated list, keeping unique UUIDs. */
export function parseClubIds(raw: string | undefined): string[] {
  if (!raw) return [];
  const ids = raw
    .split(/[\s,]+/)
    .map((value) => value.trim().toLowerCase())
    .filter((value) => UUID_RE.test(value));
  return [...new Set(ids)];
}

export function scheduledClubIds(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const configured = [
    ...parseClubIds(env.CLUB_IDS),
    ...parseClubIds(env.CLUB_ID),
  ];
  if (configured.length === 0 && env.NODE_ENV !== "production") {
    configured.push(...parseClubIds(DEV_CLUB_ID));
  }
  return [...new Set(configured)];
}

export type ClubIdSource =
  | readonly string[]
  | (() => Promise<readonly string[]>);

/**
 * Builds a resolver returning configured club ids plus every club the
 * lookup reports. A failing lookup degrades to the configured ids
 * (and is logged) instead of stopping all scheduled work.
 */
export function createClubIdResolver(
  configured: readonly string[],
  lookup: () => Promise<readonly string[]>,
  logger: JobLogger = defaultLogger,
): () => Promise<string[]> {
  return async () => {
    let discovered: readonly string[] = [];
    try {
      discovered = await lookup();
    } catch (error) {
      logger.error("Club discovery failed; using configured clubs only", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
    const ids = [...configured, ...discovered]
      .map((id) => id.toLowerCase())
      .filter((id) => UUID_RE.test(id));
    return [...new Set(ids)];
  };
}

export class ClubJobScheduler {
  private timer: ReturnType<typeof setInterval> | undefined;
  private ticking = false;
  private readonly nextRunAt = new Map<string, number>();
  private readonly logger: JobLogger;
  private readonly pollingIntervalMs: number;

  constructor(
    private readonly systems: ReadonlyMap<string, ScheduledJobSystem>,
    private readonly clubIds: ClubIdSource,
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
    if (Array.isArray(this.clubIds) && this.clubIds.length === 0) {
      this.logger.error(
        "Club job scheduler not started: no club id configured (set CLUB_ID or CLUB_IDS)",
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
      clubs: Array.isArray(this.clubIds) ? this.clubIds.length : "dynamic",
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
    let clubIds: readonly string[];
    try {
      clubIds =
        typeof this.clubIds === "function"
          ? await this.clubIds()
          : this.clubIds;
    } catch (error) {
      this.logger.error("Could not resolve clubs for scheduled job", {
        module,
        jobId: job.id,
        error: error instanceof Error ? error.message : String(error),
      });
      return;
    }

    for (const clubId of clubIds) {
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
