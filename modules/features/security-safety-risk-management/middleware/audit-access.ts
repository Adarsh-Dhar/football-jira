import { randomUUID } from "node:crypto";

import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";

export interface AuditRecord {
  actorId?: string;
  clubId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  outcome: "success" | "denied" | "error";
  requestId?: string;
  metadata?: Record<string, unknown>;
  occurredAt: string;
}

export type AuditWriter = (
  record: AuditRecord,
) => Promise<void>;

let auditWriter: AuditWriter | null = null;

/**
 * Register the audit sink (database table, log pipeline,
 * etc.) once at startup. Until configured, audit events
 * are dropped - configure before enabling sensitive
 * routes in production.
 */
export function configureAuditWriter(
  writer: AuditWriter,
): void {
  auditWriter = writer;
}

export function buildAuditRecord(
  req: Request,
  input: {
    action: string;
    resourceType: string;
    resourceId?: string;
    outcome: AuditRecord["outcome"];
    metadata?: Record<string, unknown>;
  },
): AuditRecord {
  return {
    actorId: req.auth?.userId,
    clubId: req.clubId ?? req.auth?.clubId,
    requestId:
      req.requestId ??
      (req.headers["x-request-id"] as string) ??
      randomUUID(),
    occurredAt: new Date().toISOString(),
    ...input,
  };
}

export function resourceIdFromParam(
  req: Request,
  paramName?: string,
): string | undefined {
  if (!paramName) {
    return undefined;
  }

  const value = req.params[paramName];

  return typeof value === "string" ? value : undefined;
}

export async function persistAuditRecord(
  record: AuditRecord,
): Promise<void> {
  if (!auditWriter) {
    return;
  }

  await auditWriter(record);
}

/**
 * Records read access to sensitive resources after a
 * successful response. Best-effort: a failed audit write
 * is logged but does not block the read.
 */
export function auditAccess(input: {
  action: string;
  resourceType: string;
  resourceIdParam?: string;
}): RequestHandler {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = ((body: unknown) => {
      void persistAuditRecord(
        buildAuditRecord(req, {
          action: input.action,
          resourceType: input.resourceType,
          resourceId: resourceIdFromParam(req, input.resourceIdParam),
          outcome: "success",
        }),
      ).catch((error) => {
        console.error("audit-access write failed", error);
      });

      return originalJson(body);
    }) as Response["json"];

    next();
  };
}
