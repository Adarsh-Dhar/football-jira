// HTTP surface for the shared club-operations services.
//
// The router is dependency-injected: index.ts supplies the
// authenticate / club-context / permission middleware (already
// configured by dev-auth for every module) and a database
// factory, so this file stays free of feature-module imports.
//
// Permission vocabulary: "shared.<resource>.read|manage". Admin
// ("*") passes everything; members need the grant on their
// membership row, same as every other module.
import {
  Router,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import type { SqlClient } from "../eligibility/sql-client.ts";
import {
  SharedAuditService,
  SharedCalendarService,
  SharedDocumentService,
  SharedNotificationService,
  SharedTaskService,
} from "./services.ts";

export interface SharedOpsDeps {
  authenticate: RequestHandler;
  requireClubContext: RequestHandler;
  requirePermission: (permission: string) => RequestHandler;
  dbFactory: () => Promise<SqlClient>;
}

function clubId(req: Request): string {
  const club = (req as Request & { clubId?: string }).clubId;
  if (!club) throw new Error("Club context missing");
  return club;
}

function actorId(req: Request): string | undefined {
  return (req as Request & { auth?: { userId?: string } }).auth?.userId;
}

function sendError(res: Response, error: unknown): void {
  const status =
    error instanceof Error && "status" in error
      ? Number((error as { status: number }).status)
      : 500;
  res
    .status(status >= 400 && status < 600 ? status : 500)
    .json({ error: error instanceof Error ? error.message : String(error) });
}

export function createSharedOperationsRouter(deps: SharedOpsDeps): Router {
  const router = Router();
  router.use(deps.authenticate, deps.requireClubContext);

  const wrap =
    (fn: (req: Request, res: Response) => Promise<void>) =>
    async (req: Request, res: Response) => {
      try {
        await fn(req, res);
      } catch (error) {
        sendError(res, error);
      }
    };

  // --- Tasks -------------------------------------------------
  router.get(
    "/tasks",
    deps.requirePermission("shared.tasks.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedTaskService(db);
      res.json({
        data: await svc.list(clubId(req), {
          status: req.query.status as string | undefined,
          assigneeUserId: req.query.assigneeUserId as
            | string
            | undefined,
        }),
      });
    }),
  );

  router.post(
    "/tasks",
    deps.requirePermission("shared.tasks.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedTaskService(db);
      const body = req.body as Record<string, unknown>;
      const task = await svc.create(clubId(req), {
        title: String(body.title ?? ""),
        description: body.description as string | undefined,
        priority: body.priority as never,
        assigneeUserId: body.assigneeUserId as string | undefined,
        dueOn: body.dueOn as string | undefined,
        dependsOn: body.dependsOn as string[] | undefined,
        sourceModule: body.sourceModule as string | undefined,
        sourceRef: body.sourceRef as string | undefined,
        createdByUserId: actorId(req),
      });
      res.status(201).json({ data: task });
    }),
  );

  router.patch(
    "/tasks/:id",
    deps.requirePermission("shared.tasks.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedTaskService(db);
      const task = await svc.setStatus(
        clubId(req),
        req.params.id as string,
        (req.body as { status?: never }).status as never,
      );
      if (!task) {
        res.status(404).json({ error: "Task not found" });
        return;
      }
      res.json({ data: task });
    }),
  );

  // --- Calendar ----------------------------------------------
  router.get(
    "/calendar",
    deps.requirePermission("shared.calendar.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedCalendarService(db);
      const from = String(req.query.from ?? new Date().toISOString());
      const to = String(
        req.query.to ??
          new Date(Date.now() + 30 * 86400_000).toISOString(),
      );
      res.json({ data: await svc.listBetween(clubId(req), from, to) });
    }),
  );

  router.post(
    "/calendar",
    deps.requirePermission("shared.calendar.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedCalendarService(db);
      const body = req.body as Record<string, unknown>;
      const event = await svc.create(clubId(req), {
        title: String(body.title ?? ""),
        eventType: String(body.eventType ?? "other"),
        startsAt: String(body.startsAt ?? ""),
        endsAt: body.endsAt as string | undefined,
        allDay: body.allDay as boolean | undefined,
        location: body.location as string | undefined,
        sourceModule: body.sourceModule as string | undefined,
        sourceRef: body.sourceRef as string | undefined,
      });
      res.status(201).json({ data: event });
    }),
  );

  // --- Notifications ------------------------------------------
  router.get(
    "/notifications",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedNotificationService(db);
      const userId = actorId(req);
      if (!userId) {
        res.status(401).json({ error: "Authenticated user required" });
        return;
      }
      res.json({ data: await svc.inbox(clubId(req), userId) });
    }),
  );

  router.post(
    "/notifications/:id/read",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedNotificationService(db);
      await svc.markRead(clubId(req), req.params.id as string);
      res.json({ data: { ok: true } });
    }),
  );

  // --- Documents ----------------------------------------------
  router.get(
    "/documents",
    deps.requirePermission("shared.documents.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db);
      res.json({
        data: await svc.list(clubId(req), {
          category: req.query.category as string | undefined,
        }),
      });
    }),
  );

  // --- Audit (read-only; writes happen inside services) --------
  router.get(
    "/audit",
    deps.requirePermission("shared.audit.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const limit = Math.min(Number(req.query.limit ?? 100), 500);
      const r = await db.query<Record<string, unknown>>(
        `SELECT * FROM shared_audit_events
         WHERE club_id = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [clubId(req), limit],
      );
      res.json({ data: r.rows });
    }),
  );

  return router;
}
