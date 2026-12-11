// DEV ONLY - endpoints that run every registered job on demand with a
// club context and capture the per-job log lines, so scripts can see
// which jobs actually find records. Never mount in production.
//
//   GET  /dev/jobs                      -> { modules: [...] }
//   POST /dev/jobs/:module/run-all      -> { data: [{ jobId, status, logs, ... }] }
//   POST /dev/jobs/:module/:jobId/run   -> { data: { jobId, status, logs, ... } }
//
// Auth: Authorization: Bearer $DEV_TOKEN. Club context comes from the
// x-club-id header (must be a UUID) or falls back to DEV_CLUB_ID.
import { AsyncLocalStorage } from "node:async_hooks";
import { Router } from "express";
import type {
  Express,
  NextFunction,
  Request,
  Response,
} from "express";

import { DEV_CLUB_ID, DEV_TOKEN } from "./dev-auth.ts";
import type {
  ScheduledJobSystem,
} from "./club-job-scheduler.ts";
import {
  isUuid,
  runWithClubContext,
} from "./shared/database/context.ts";

export interface DevJobLogEntry {
  level: "info" | "warn" | "error";
  message: string;
}

export interface DevJobRunResult {
  jobId: string;
  status: string;
  attempts?: number;
  durationMs?: number;
  error?: string;
}

// The shape every module's create*JobSystem() returns that we need.
export interface DevJobSystem extends ScheduledJobSystem {
  start(): void;
  stop(): void;
  runNow(jobId: string): Promise<DevJobRunResult>;
}

interface JobLogger {
  info(message: string, metadata?: Record<string, unknown>): void;
  warn(message: string, metadata?: Record<string, unknown>): void;
  error(message: string, metadata?: Record<string, unknown>): void;
}

// Job systems are built once at startup with this logger. Outside a
// dev-jobs run it behaves exactly like `console`; inside one it also
// appends to the AsyncLocalStorage buffer for the HTTP response.
const logStore = new AsyncLocalStorage<DevJobLogEntry[]>();

function capture(
  level: DevJobLogEntry["level"],
  message: unknown,
): void {
  logStore.getStore()?.push({ level, message: String(message) });
}

export const devJobLogger: JobLogger = {
  info(message, metadata) {
    capture("info", message);
    console.info(message, metadata ?? {});
  },
  warn(message, metadata) {
    capture("warn", message);
    console.warn(message, metadata ?? {});
  },
  error(message, metadata) {
    capture("error", message);
    console.error(message, metadata ?? {});
  },
};

function clubIdFor(req: Request): string {
  const header = req.headers["x-club-id"];
  const value = Array.isArray(header) ? header[0] : header;
  return value && isUuid(value) ? value : DEV_CLUB_ID;
}

async function runJob(
  system: DevJobSystem,
  clubId: string,
  jobId: string,
): Promise<{ result: DevJobRunResult; logs: DevJobLogEntry[] }> {
  const logs: DevJobLogEntry[] = [];
  const result = await logStore.run(logs, () =>
    runWithClubContext(clubId, () => system.runNow(jobId)),
  );
  return { result, logs };
}

function requireDevToken(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.headers.authorization !== `Bearer ${DEV_TOKEN}`) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  next();
}

export function registerDevJobs(
  app: Express,
  systems: ReadonlyMap<string, DevJobSystem>,
): void {
  const router = Router();
  router.use(requireDevToken);

  router.get("/", (_req, res) => {
    res.json({ modules: [...systems.keys()] });
  });

  router.post("/:module/run-all", async (req, res) => {
    const system = systems.get(req.params.module);
    if (!system) {
      res.status(404).json({ error: `unknown module: ${req.params.module}` });
      return;
    }
    const clubId = clubIdFor(req);
    const data = [];
    for (const job of system.getAllJobs()) {
      try {
        const { result, logs } = await runJob(system, clubId, job.id);
        data.push({ ...result, logs });
      } catch (error) {
        data.push({
          jobId: job.id,
          status: "error",
          error: error instanceof Error ? error.message : String(error),
          logs: [],
        });
      }
    }
    res.json({ data });
  });

  router.post("/:module/:jobId/run", async (req, res) => {
    const system = systems.get(req.params.module);
    if (!system) {
      res.status(404).json({ error: `unknown module: ${req.params.module}` });
      return;
    }
    const clubId = clubIdFor(req);
    try {
      const { result, logs } = await runJob(
        system,
        clubId,
        req.params.jobId,
      );
      res.json({ data: { ...result, logs } });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.use("/dev/jobs", router);
}
