import {
  Router,
  type Request,
  type RequestHandler,
  type Response,
} from "express";

import {
  getVerifyReport,
  resetDemoData,
  seedClub,
  type SeedSummary,
} from "./service.js";
import type { VerifyReport } from "./verify.js";

/**
 * MATCHDAY OS — Demo Club Setup HTTP surface.
 *
 * Development-only router mounted at /demo by index.ts (never in
 * production). Exposes the same operations as the demo:seed /
 * demo:verify / demo:reset CLI commands so the MATCHDAY OS admin UI
 * can populate a club without manual data entry.
 *
 *   GET  /demo/status  - current/last seed job state + log tail
 *   GET  /demo/verify  - post-seed verification report (JSON)
 *   POST /demo/seed    - start (or join) the demo seed for x-club-id
 *   POST /demo/reset   - delete only demo-seeded rows ({confirm:true})
 *
 * Seeding runs in the background so long populates cannot hit HTTP
 * timeouts; the UI polls /demo/status for progress.
 */

export interface DemoRouterDeps {
  authenticate: RequestHandler;
  requireClubContext: RequestHandler;
  /** Permission gate applied to every route (admin "*" only). */
  requirePermission: (permission: string) => RequestHandler;
}

type JobStatus = "idle" | "running" | "done" | "failed";

interface DemoJob {
  status: JobStatus;
  clubId: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  logs: string[];
  summary: SeedSummary | null;
  error: string | null;
}

const MAX_LOG_LINES = 300;

export function createDemoRouter(deps: DemoRouterDeps): Router {
  const router = Router();
  const job: DemoJob = {
    status: "idle",
    clubId: null,
    startedAt: null,
    finishedAt: null,
    logs: [],
    summary: null,
    error: null,
  };

  const log = (line: string) => {
    job.logs.push(line);
    if (job.logs.length > MAX_LOG_LINES) {
      job.logs.splice(0, job.logs.length - MAX_LOG_LINES);
    }
  };

  router.use(
    deps.authenticate,
    deps.requireClubContext,
    deps.requirePermission("*"),
  );

  function clubIdOf(req: Request): string {
    const clubId = (req as Request & { clubId?: string }).clubId;
    if (!clubId) throw new Error("Club context missing");
    return clubId;
  }

  function sendError(res: Response, err: unknown): void {
    const status =
      err && typeof err === "object" && "status" in err
        ? Number((err as { status?: number }).status)
        : 500;
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }

  router.get("/status", (_req, res) => {
    res.json({
      status: job.status,
      clubId: job.clubId,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      logs: job.logs,
      summary: job.summary,
      error: job.error,
    });
  });

  router.get("/verify", async (req, res) => {
    try {
      const report: VerifyReport = await getVerifyReport(clubIdOf(req));
      res.json(report);
    } catch (err) {
      sendError(res, err);
    }
  });

  router.post("/seed", (req, res) => {
    const clubId = clubIdOf(req);
    if (job.status === "running") {
      res.status(409).json({
        error: "A demo seed is already running",
        status: job.status,
      });
      return;
    }
    job.status = "running";
    job.clubId = clubId;
    job.startedAt = new Date().toISOString();
    job.finishedAt = null;
    job.logs = [];
    job.summary = null;
    job.error = null;
    res.status(202).json({ status: "running", clubId });

    void seedClub(clubId, { onLog: log })
      .then((summary) => {
        job.summary = summary;
        job.status = "done";
        job.finishedAt = new Date().toISOString();
      })
      .catch((err) => {
        job.error = err instanceof Error ? err.message : String(err);
        job.status = "failed";
        job.finishedAt = new Date().toISOString();
        log(`[demo] seed failed: ${job.error}`);
      });
  });

  router.post("/reset", async (req, res) => {
    if (job.status === "running") {
      res.status(409).json({ error: "A demo seed is still running" });
      return;
    }
    if ((req.body as { confirm?: boolean } | undefined)?.confirm !== true) {
      res.status(400).json({
        error: "Pass {\"confirm\": true} to delete demo-seeded rows",
      });
      return;
    }
    try {
      const summary = await resetDemoData(clubIdOf(req));
      res.json(summary);
    } catch (err) {
      sendError(res, err);
    }
  });

  return router;
}
