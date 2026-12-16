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
  canAccessDocument,
  DOCUMENT_CLASSIFICATION_MANAGE_PERMISSION,
  DOCUMENT_CLASSIFICATIONS,
  SharedAuditService,
  SharedCalendarService,
  SharedDocumentService,
  SharedNotificationService,
  SharedTaskService,
  type SharedDocumentStorage,
  type TaskPriority,
  type TaskStatus,
} from "./services.ts";
import { SharedApprovalService } from "./approvals.ts";
import { NotificationDeliveryService } from "./delivery.ts";
import { hasPermission } from "../permissions/matcher.ts";

export interface SharedOpsDeps {
  authenticate: RequestHandler;
  requireClubContext: RequestHandler;
  requirePermission: (permission: string) => RequestHandler;
  dbFactory: () => Promise<SqlClient>;
  /** Optional object storage for document downloads/versions. */
  documentStorage?: SharedDocumentStorage;
}

function clubId(req: Request): string {
  const club = (req as Request & { clubId?: string }).clubId;
  if (!club) throw new Error("Club context missing");
  return club;
}

function actorId(req: Request): string | undefined {
  return (req as Request & { auth?: { userId?: string } }).auth?.userId;
}

/** Permission strings on the authenticated principal ("*" = admin). */
function permissionsOf(req: Request): string[] {
  return (
    (req as Request & { auth?: { permissions?: string[] } }).auth
      ?.permissions ?? []
  );
}

/**
 * True when the caller may see this document. Confidential and
 * restricted classifications (and sensitive categories) need
 * their elevated grants on top of shared.documents.read.
 */
function canReadDocument(
  req: Request,
  doc: { classification: string; category?: string | null },
): boolean {
  return canAccessDocument(doc, permissionsOf(req));
}

/**
 * Classification changes are a privileged act: assigning or
 * changing a document to/from confidential or restricted requires
 * the classification-manage grant, separate from plain manage.
 */
function classificationChangeAllowed(
  req: Request,
  classification: string | undefined,
): boolean {
  if (classification === undefined) return true;
  if (
    !DOCUMENT_CLASSIFICATIONS.includes(
      classification as (typeof DOCUMENT_CLASSIFICATIONS)[number],
    )
  ) {
    return true; // service-side validation reports the bad value
  }
  if (classification === "public" || classification === "internal") {
    return true;
  }
  return hasPermission(
    permissionsOf(req),
    DOCUMENT_CLASSIFICATION_MANAGE_PERMISSION,
  );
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

  // Assignable club members for the task assignment UI.
  router.get(
    "/tasks/members",
    deps.requirePermission("shared.tasks.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedTaskService(db);
      res.json({ data: await svc.listMembers(clubId(req)) });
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
      const body = req.body as Record<string, unknown>;
      const id = req.params.id as string;

      // { status } keeps the legacy single-field behaviour; any
      // other field routes through the full update path.
      if (typeof body.status === "string" && Object.keys(body).length === 1) {
        const task = await svc.setStatus(
          clubId(req),
          id,
          body.status as TaskStatus,
        );
        if (!task) {
          res.status(404).json({ error: "Task not found" });
          return;
        }
        res.json({ data: task });
        return;
      }

      const hasFields = [
        "title",
        "description",
        "priority",
        "dueOn",
        "dependsOn",
        "assigneeUserId",
      ].some((k) => body[k] !== undefined);
      if (!hasFields && typeof body.status !== "string") {
        res.status(400).json({ error: "No updatable fields supplied" });
        return;
      }

      let task = hasFields
        ? await svc.update(clubId(req), id, {
            title: body.title as string | undefined,
            description: body.description as string | null | undefined,
            priority: body.priority as TaskPriority | undefined,
            dueOn: body.dueOn as string | null | undefined,
            dependsOn: body.dependsOn as string[] | undefined,
          })
        : await svc.get(clubId(req), id);
      if (!task) {
        res.status(404).json({ error: "Task not found" });
        return;
      }
      // Assignment and status can ride along in the same request.
      if (body.assigneeUserId !== undefined) {
        task = await svc.assign(
          clubId(req),
          id,
          (body.assigneeUserId as string | null) ?? null,
        );
      }
      if (typeof body.status === "string") {
        task = await svc.setStatus(clubId(req), id, body.status as TaskStatus);
      }
      res.json({ data: task });
    }),
  );

  router.post(
    "/tasks/:id/assign",
    deps.requirePermission("shared.tasks.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedTaskService(db);
      const body = req.body as { assigneeUserId?: string | null };
      const task = await svc.assign(
        clubId(req),
        req.params.id as string,
        body.assigneeUserId ?? null,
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
      res.json({
        data: await svc.listBetween(clubId(req), from, to, {
          eventType: req.query.eventType as string | undefined,
          sourceModule: req.query.sourceModule as string | undefined,
        }),
      });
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
        recurrenceRule: body.recurrenceRule as string | undefined,
        sourceModule: body.sourceModule as string | undefined,
        sourceRef: body.sourceRef as string | undefined,
      });
      res.status(201).json({ data: event });
    }),
  );

  router.patch(
    "/calendar/:id",
    deps.requirePermission("shared.calendar.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedCalendarService(db);
      const body = req.body as Record<string, unknown>;
      const event = await svc.update(clubId(req), req.params.id as string, {
        title: body.title as string | undefined,
        eventType: body.eventType as string | undefined,
        startsAt: body.startsAt as string | undefined,
        endsAt: body.endsAt as string | null | undefined,
        allDay: body.allDay as boolean | undefined,
        location: body.location as string | null | undefined,
        recurrenceRule: body.recurrenceRule as string | null | undefined,
      });
      if (!event) {
        res.status(404).json({ error: "Calendar event not found" });
        return;
      }
      res.json({ data: event });
    }),
  );

  router.post(
    "/calendar/:id/cancel",
    deps.requirePermission("shared.calendar.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedCalendarService(db);
      const event = await svc.cancel(clubId(req), req.params.id as string);
      if (!event) {
        res.status(404).json({ error: "Calendar event not found" });
        return;
      }
      res.json({ data: event });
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
    "/notifications/read-all",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedNotificationService(db);
      const userId = actorId(req);
      if (!userId) {
        res.status(401).json({ error: "Authenticated user required" });
        return;
      }
      const count = await svc.markAllRead(clubId(req), userId);
      res.json({ data: { marked: count } });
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

  router.get(
    "/notifications/preferences",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedNotificationService(db);
      const userId = actorId(req);
      if (!userId) {
        res.status(401).json({ error: "Authenticated user required" });
        return;
      }
      res.json({ data: await svc.getPreferences(clubId(req), userId) });
    }),
  );

  router.put(
    "/notifications/preferences",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedNotificationService(db);
      const userId = actorId(req);
      if (!userId) {
        res.status(401).json({ error: "Authenticated user required" });
        return;
      }
      const body = req.body as {
        type?: string;
        channel?: string;
        enabled?: boolean;
      };
      if (!body.type || typeof body.enabled !== "boolean") {
        res.status(400).json({ error: "type and enabled are required" });
        return;
      }
      const pref = await svc.setPreference(clubId(req), userId, {
        type: body.type,
        channel: body.channel,
        enabled: body.enabled,
      });
      res.json({ data: pref });
    }),
  );

  // --- Notification delivery (email / push) -------------------
  //
  // Contacts are the per-user destination addresses for external
  // channels; deliveries are the queue + history. Processing also
  // runs on the shared relay tick; the manual endpoint exists for
  // operators and tests.
  router.get(
    "/notifications/contacts",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new NotificationDeliveryService(db);
      const userId = actorId(req);
      if (!userId) {
        res.status(401).json({ error: "Authenticated user required" });
        return;
      }
      res.json({ data: await svc.listContacts(clubId(req), userId) });
    }),
  );

  router.put(
    "/notifications/contacts",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new NotificationDeliveryService(db);
      const userId = actorId(req);
      if (!userId) {
        res.status(401).json({ error: "Authenticated user required" });
        return;
      }
      const body = req.body as { channel?: string; address?: string };
      try {
        const contact = await svc.setContact(clubId(req), userId, {
          channel: String(body.channel ?? ""),
          address: String(body.address ?? ""),
        });
        res.json({ data: contact });
      } catch (error) {
        res
          .status(400)
          .json({ error: error instanceof Error ? error.message : "Invalid contact" });
      }
    }),
  );

  router.get(
    "/notifications/deliveries",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new NotificationDeliveryService(db);
      res.json({
        data: await svc.listDeliveries(clubId(req), {
          status: req.query.status as string | undefined,
          limit: req.query.limit
            ? Number(req.query.limit)
            : undefined,
        }),
      });
    }),
  );

  router.post(
    "/notifications/deliveries/process",
    deps.requirePermission("shared.notifications.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new NotificationDeliveryService(db);
      const result = await svc.processPending(clubId(req));
      res.json({ data: result });
    }),
  );

  // --- Documents ----------------------------------------------
  router.get(
    "/documents",
    deps.requirePermission("shared.documents.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const docs = await svc.list(clubId(req), {
        category: req.query.category as string | undefined,
        classification: req.query.classification as string | undefined,
      });
      // Classification is access control, not just a label: drop
      // documents the caller's grants do not cover.
      res.json({
        data: docs.filter((d) => canReadDocument(req, d)),
      });
    }),
  );

  router.post(
    "/documents",
    deps.requirePermission("shared.documents.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const body = req.body as Record<string, unknown>;
      if (!body.title || !body.storageKey) {
        res.status(400).json({ error: "title and storageKey are required" });
        return;
      }
      if (
        !classificationChangeAllowed(
          req,
          body.classification as string | undefined,
        )
      ) {
        res.status(403).json({
          error:
            "Missing permission to register a document with this classification",
        });
        return;
      }
      const doc = await svc.register(clubId(req), {
        title: String(body.title),
        category: body.category as string | undefined,
        storageKey: String(body.storageKey),
        contentType: body.contentType as string | undefined,
        sizeBytes: body.sizeBytes as number | undefined,
        classification: body.classification as string | undefined,
        uploadedByUserId: actorId(req),
        metadata: body.metadata as Record<string, unknown> | undefined,
      });
      res.status(201).json({ data: doc });
    }),
  );

  router.get(
    "/documents/:id",
    deps.requirePermission("shared.documents.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const doc = await svc.get(clubId(req), req.params.id as string);
      // 404 rather than 403 so restricted documents do not leak
      // their existence to callers without the read grant.
      if (!doc || !canReadDocument(req, doc)) {
        res.status(404).json({ error: "Document not found" });
        return;
      }
      res.json({ data: doc });
    }),
  );

  /** Version history for a document family, oldest first. */
  router.get(
    "/documents/:id/versions",
    deps.requirePermission("shared.documents.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const versions = await svc.listVersions(
        clubId(req),
        req.params.id as string,
      );
      if (versions.length === 0) {
        res.status(404).json({ error: "Document not found" });
        return;
      }
      res.json({
        data: versions.filter((v) => canReadDocument(req, v)),
      });
    }),
  );

  /** Register metadata controls: title, category, classification. */
  router.patch(
    "/documents/:id",
    deps.requirePermission("shared.documents.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const body = req.body as Record<string, unknown>;
      const existing = await svc.get(clubId(req), req.params.id as string);
      if (existing && !canReadDocument(req, existing)) {
        res.status(403).json({
          error: "Missing permission for this document's classification",
        });
        return;
      }
      const requestedClassification =
        body.classification as string | undefined;
      if (
        requestedClassification !== undefined &&
        requestedClassification !== existing?.classification &&
        !classificationChangeAllowed(req, requestedClassification)
      ) {
        res.status(403).json({
          error: "Missing permission to change document classification",
        });
        return;
      }
      const doc = await svc.update(clubId(req), req.params.id as string, {
        title: body.title as string | undefined,
        category: body.category as string | null | undefined,
        classification: body.classification as string | undefined,
      });
      if (!doc) {
        res.status(404).json({ error: "Document not found" });
        return;
      }
      res.json({ data: doc });
    }),
  );

  /**
   * Real document upload: the client sends base64 bytes (Forge UI
   * Kit cannot multipart-post), the service stores the object via
   * the configured storage port and registers the row. Capped at
   * 8 MiB decoded - larger artefacts belong in linked storage.
   */
  const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

  function decodeUploadBody(
    res: Response,
    body: Record<string, unknown>,
  ): { fileName: string; contentType?: string; data: Buffer } | null {
    const dataBase64 = body.dataBase64;
    if (typeof dataBase64 !== "string" || !dataBase64) {
      res.status(400).json({ error: "dataBase64 is required" });
      return null;
    }
    const data = Buffer.from(dataBase64, "base64");
    if (data.byteLength === 0 || data.byteLength > MAX_UPLOAD_BYTES) {
      res.status(413).json({
        error: `File must be between 1 byte and ${MAX_UPLOAD_BYTES} bytes`,
      });
      return null;
    }
    return {
      fileName: String(body.fileName ?? "file"),
      contentType: body.contentType as string | undefined,
      data,
    };
  }

  router.post(
    "/documents/upload",
    deps.requirePermission("shared.documents.manage"),
    wrap(async (req, res) => {
      const body = req.body as Record<string, unknown>;
      if (!body.title) {
        res.status(400).json({ error: "title is required" });
        return;
      }
      if (
        !classificationChangeAllowed(
          req,
          body.classification as string | undefined,
        )
      ) {
        res.status(403).json({
          error:
            "Missing permission to upload a document with this classification",
        });
        return;
      }
      const file = decodeUploadBody(res, body);
      if (!file) return;
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const doc = await svc.upload(clubId(req), {
        title: String(body.title),
        category: body.category as string | undefined,
        classification: body.classification as string | undefined,
        fileName: file.fileName,
        contentType: file.contentType,
        body: file.data,
        uploadedByUserId: actorId(req),
        metadata: body.metadata as Record<string, unknown> | undefined,
      });
      res.status(201).json({ data: doc });
    }),
  );

  router.post(
    "/documents/:id/versions/upload",
    deps.requirePermission("shared.documents.manage"),
    wrap(async (req, res) => {
      const file = decodeUploadBody(res, req.body as Record<string, unknown>);
      if (!file) return;
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const existing = await svc.get(clubId(req), req.params.id as string);
      if (existing && !canReadDocument(req, existing)) {
        res.status(403).json({
          error: "Missing permission for this document's classification",
        });
        return;
      }
      const doc = await svc.uploadVersion(
        clubId(req),
        req.params.id as string,
        {
          fileName: file.fileName,
          contentType: file.contentType,
          body: file.data,
          uploadedByUserId: actorId(req),
        },
      );
      if (!doc) {
        res.status(404).json({ error: "Document not found" });
        return;
      }
      res.status(201).json({ data: doc });
    }),
  );

  router.post(
    "/documents/:id/versions",
    deps.requirePermission("shared.documents.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const body = req.body as Record<string, unknown>;
      const existing = await svc.get(clubId(req), req.params.id as string);
      if (existing && !canReadDocument(req, existing)) {
        res.status(403).json({
          error: "Missing permission for this document's classification",
        });
        return;
      }
      if (!body.storageKey) {
        res.status(400).json({ error: "storageKey is required" });
        return;
      }
      const doc = await svc.createVersion(clubId(req), req.params.id as string, {
        storageKey: String(body.storageKey),
        contentType: body.contentType as string | undefined,
        sizeBytes: body.sizeBytes as number | undefined,
        uploadedByUserId: actorId(req),
        metadata: body.metadata as Record<string, unknown> | undefined,
      });
      if (!doc) {
        res.status(404).json({ error: "Document not found" });
        return;
      }
      res.status(201).json({ data: doc });
    }),
  );

  // Download goes through a separate permission and returns a
  // short-lived URL - the raw storage key is never exposed.
  router.get(
    "/documents/:id/download",
    deps.requirePermission("shared.documents.download"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedDocumentService(db, deps.documentStorage);
      const doc = await svc.get(clubId(req), req.params.id as string);
      // Same 404 as a missing document: the download grant alone
      // must not reveal that a restricted file exists.
      if (!doc || !canReadDocument(req, doc)) {
        res.status(404).json({
          error: "Document not found or storage not configured",
        });
        return;
      }
      const result = await svc.createDownloadUrl(
        clubId(req),
        req.params.id as string,
      );
      if (!result) {
        res.status(404).json({
          error: "Document not found or storage not configured",
        });
        return;
      }
      res.json({ data: result });
    }),
  );

  // --- Approvals ------------------------------------------------
  router.get(
    "/approvals",
    deps.requirePermission("shared.approvals.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      res.json({
        data: await svc.list(clubId(req), {
          status: req.query.status as string | undefined,
          sourceModule: req.query.sourceModule as string | undefined,
        }),
      });
    }),
  );

  router.post(
    "/approvals",
    deps.requirePermission("shared.approvals.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      const body = req.body as Record<string, unknown>;
      if (!body.title) {
        res.status(400).json({ error: "title is required" });
        return;
      }
      const approval = await svc.request(clubId(req), {
        title: String(body.title),
        description: body.description as string | undefined,
        payload: body.payload as Record<string, unknown> | undefined,
        sourceModule: body.sourceModule as string | undefined,
        sourceRef: body.sourceRef as string | undefined,
        expiresAt: body.expiresAt as string | undefined,
        requestedByUserId: actorId(req),
      });
      res.status(201).json({ data: approval });
    }),
  );

  router.get(
    "/approvals/:id",
    deps.requirePermission("shared.approvals.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      const approval = await svc.get(clubId(req), req.params.id as string);
      if (!approval) {
        res.status(404).json({ error: "Approval not found" });
        return;
      }
      res.json({ data: approval });
    }),
  );

  for (const decision of ["approve", "reject"] as const) {
    router.post(
      `/approvals/:id/${decision}`,
      deps.requirePermission("shared.approvals.decide"),
      wrap(async (req, res) => {
        const db = await deps.dbFactory();
        const svc = new SharedApprovalService(db);
        const body = req.body as { notes?: string; stepId?: string };
        const approval =
          decision === "approve"
            ? await svc.approve(
                clubId(req),
                req.params.id as string,
                actorId(req),
                body.notes,
                body.stepId,
              )
            : await svc.reject(
                clubId(req),
                req.params.id as string,
                actorId(req),
                body.notes,
                body.stepId,
              );
        if (!approval) {
          res.status(404).json({ error: "Approval not found" });
          return;
        }
        res.json({ data: approval });
      }),
    );
  }

  // Multi-stage chain visibility: steps plus their decision log.
  router.get(
    "/approvals/:id/steps",
    deps.requirePermission("shared.approvals.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      const approval = await svc.get(clubId(req), req.params.id as string);
      if (!approval) {
        res.status(404).json({ error: "Approval not found" });
        return;
      }
      const [steps, decisions] = await Promise.all([
        svc.listSteps(clubId(req), approval.id),
        svc.listStepDecisions(clubId(req), approval.id),
      ]);
      res.json({ data: { steps, decisions } });
    }),
  );

  // Delegate a pending step to another user.
  router.post(
    "/approvals/:id/steps/:stepId/delegate",
    deps.requirePermission("shared.approvals.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      const body = req.body as { userId?: string };
      if (!body.userId) {
        res.status(400).json({ error: "userId is required" });
        return;
      }
      const step = await svc.delegateStep(
        clubId(req),
        req.params.id as string,
        req.params.stepId as string,
        String(body.userId),
        actorId(req),
      );
      if (!step) {
        res.status(404).json({ error: "Approval not found" });
        return;
      }
      res.json({ data: step });
    }),
  );

  // Approval policy templates (multi-stage chains).
  router.get(
    "/approval-policies",
    deps.requirePermission("shared.approvals.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      res.json({ data: await svc.listPolicies(clubId(req)) });
    }),
  );

  router.post(
    "/approval-policies",
    deps.requirePermission("shared.approvals.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      const body = req.body as {
        name?: string;
        sourceModule?: string;
        minAmount?: number;
        active?: boolean;
        steps?: Array<{
          stepOrder?: number;
          name?: string;
          approverUserId?: string;
          requiredApprovals?: number;
        }>;
      };
      const policy = await svc.createPolicy(clubId(req), {
        name: String(body.name ?? ""),
        sourceModule: String(body.sourceModule ?? ""),
        minAmount: body.minAmount,
        active: body.active,
        steps: (body.steps ?? []).map((s) => ({
          stepOrder: Number(s.stepOrder),
          name: String(s.name ?? ""),
          approverUserId: s.approverUserId,
          requiredApprovals: s.requiredApprovals,
        })),
      });
      res.status(201).json({ data: policy });
    }),
  );

  router.post(
    "/approvals/:id/cancel",
    deps.requirePermission("shared.approvals.manage"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const svc = new SharedApprovalService(db);
      const approval = await svc.cancel(
        clubId(req),
        req.params.id as string,
        actorId(req),
      );
      if (!approval) {
        res.status(404).json({ error: "Approval not found" });
        return;
      }
      res.json({ data: approval });
    }),
  );

  // --- Audit (read-only; writes happen inside services) --------
  //
  // Filterable, cursor-paginated audit feed. Filters: action,
  // actorId, resourceType, resourceId, from, to (ISO dates on
  // created_at) and cursor/limit for keyset pagination. The
  // response keeps `data` as the row array for existing clients
  // and adds `meta.nextCursor` when another page exists.
  router.get(
    "/audit",
    deps.requirePermission("shared.audit.read"),
    wrap(async (req, res) => {
      const db = await deps.dbFactory();
      const q = req.query as Record<string, string | undefined>;
      const limit = Math.min(
        Math.max(Number(q.limit ?? 50) || 50, 1),
        200,
      );

      const conditions: string[] = ["club_id = $1"];
      const params: unknown[] = [clubId(req)];
      const push = (condition: string, value: unknown) => {
        params.push(value);
        conditions.push(condition.replace("?", `$${params.length}`));
      };

      if (q.action) push("action = ?", q.action);
      if (q.actorId) push("actor_user_id = ?", q.actorId);
      if (q.resourceType) push("resource_type = ?", q.resourceType);
      if (q.resourceId) push("resource_id = ?", q.resourceId);
      if (q.from) {
        const from = new Date(q.from);
        if (!Number.isNaN(from.getTime())) {
          push("created_at >= ?", from.toISOString());
        }
      }
      if (q.to) {
        const to = new Date(q.to);
        if (!Number.isNaN(to.getTime())) {
          push("created_at <= ?", to.toISOString());
        }
      }

      // Keyset cursor: "<created_at ISO>|<id>" of the last row on
      // the previous page. Rows are ordered newest-first.
      if (q.cursor) {
        try {
          const decoded = JSON.parse(
            Buffer.from(q.cursor, "base64").toString("utf8"),
          ) as { createdAt?: string; id?: string };
          if (decoded.createdAt && decoded.id) {
            params.push(decoded.createdAt, decoded.id);
            conditions.push(
              `(created_at < $${params.length - 1} OR (created_at = $${params.length - 1} AND id < $${params.length}))`,
            );
          }
        } catch {
          // Malformed cursor is ignored rather than failing the
          // request; the first page is returned instead.
        }
      }

      params.push(limit + 1);
      const r = await db.query<Record<string, unknown>>(
        `SELECT * FROM shared_audit_events
         WHERE ${conditions.join(" AND ")}
         ORDER BY created_at DESC, id DESC
         LIMIT $${params.length}`,
        params,
      );

      const rows = r.rows;
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const last = page[page.length - 1];
      const nextCursor =
        hasMore && last
          ? Buffer.from(
              JSON.stringify({
                createdAt: last.created_at,
                id: last.id,
              }),
            ).toString("base64")
          : null;

      res.json({ data: page, meta: { nextCursor } });
    }),
  );

  return router;
}
