import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";

import {
  auditOutcome,
  buildAuditRecord,
  persistAuditRecord,
  resourceIdFromParam,
} from "./audit-access.ts";

/**
 * Records mutations. Fail-closed: the response is only sent
 * after the audit record is persisted, and an audit failure
 * surfaces as an error instead of silently allowing the
 * operation.
 */
export function auditMutation(input: {
  action: string;
  resourceType: string;
  resourceIdParam?: string;
  metadata?: (req: Request) => Record<string, unknown>;
}): RequestHandler {
  return (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    const originalJson = res.json.bind(res);

    res.json = ((body: unknown) => {
      void (async () => {
        try {
          await persistAuditRecord(
            buildAuditRecord(req, {
              action: input.action,
              resourceType: input.resourceType,
              resourceId: resourceIdFromParam(
                req,
                input.resourceIdParam,
              ),
              // res.json is also invoked by the error handler, so
              // the outcome must reflect the status actually sent.
              outcome: auditOutcome(res.statusCode),
              metadata: input.metadata?.(req),
            }),
          );

          originalJson(body);
        } catch (error) {
          next(error);
        }
      })();

      return res;
    }) as Response["json"];

    next();
  };
}
