// Express middleware that enforces field-level confidentiality on
// the way OUT. Handlers keep returning full records; this wraps
// res.json once per request and runs every payload through
// filterConfidentialFields() for the module's registered domain,
// using the authenticated principal's permission strings.
//
// Mount it on the module router BEFORE the routes so every
// response - list, detail, create, update - is filtered. It is
// supplemental to requirePermission: routes still gate WHO may
// call; this gates WHICH FIELDS they may see.
//
// Permissions are resolved LAZILY inside the res.json wrapper:
// module routers populate req.auth inside their domain routers,
// which run AFTER this middleware, so reading permissions eagerly
// here would always see an empty set.
import type { NextFunction, Request, Response } from "express";
import {
  filterConfidentialFields,
  sensitiveFieldsFor,
} from "./field-policy.ts";
import { restrictedFieldWritePermission } from "./actions.ts";
import { hasPermission } from "./matcher.ts";

interface AuthPrincipal {
  permissions?: string[];
}

function principalPermissions(req: Request): string[] {
  return (
    (req as Request & { auth?: AuthPrincipal }).auth?.permissions ?? []
  );
}

export function confidentialFieldFilter(domain: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) =>
      originalJson(
        filterConfidentialFields(
          domain,
          body,
          principalPermissions(req),
        ),
      )) as Response["json"];
    next();
  };
}

function bodyContainsRestrictedField(
  domain: string,
  value: unknown,
  permissions: readonly string[],
): boolean {
  const rules = sensitiveFieldsFor(domain);
  if (!rules.length) return false;

  const walk = (node: unknown): boolean => {
    if (Array.isArray(node)) {
      return node.some(walk);
    }
    if (typeof node !== "object" || node === null) {
      return false;
    }
    for (const [key, fieldValue] of Object.entries(node)) {
      const rule = rules.find((r) => r.field === key);
      if (
        rule &&
        !hasPermission(
          permissions,
          restrictedFieldWritePermission(domain, rule.cls),
        )
      ) {
        return true;
      }
      if (walk(fieldValue)) {
        return true;
      }
    }
    return false;
  };

  return walk(value);
}

/**
 * Write-side enforcement of field-level confidentiality. A
 * response filter alone is not enough: a principal without the
 * restricted WRITE permission must not be able to SUBMIT or
 * CHANGE confidential fields either. Writes require the
 * "<domain>.restricted.<class>.update" grant - the matching
 * ".read" permission alone is not sufficient, so a role that may
 * view sensitive data is not automatically allowed to change it.
 *
 * Returns true when the request may proceed. When the JSON body
 * contains a registered sensitive field the principal may not
 * touch, it responds 403 and returns false.
 *
 * This must run AFTER authentication has populated req.auth -
 * modules invoke it from their authenticate middleware, which
 * every domain router applies before its handlers.
 */
export function confidentialWriteCheck(
  domain: string,
  req: Request,
  res: Response,
): boolean {
  if (
    req.body !== undefined &&
    req.body !== null &&
    bodyContainsRestrictedField(
      domain,
      req.body,
      principalPermissions(req),
    )
  ) {
    res.status(403).json({
      error:
        "Request contains confidential fields you are not permitted to modify",
    });
    return false;
  }
  return true;
}

/**
 * Middleware form of confidentialWriteCheck for routers that mount
 * it after their authenticate middleware.
 */
export function confidentialFieldWriteGuard(domain: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (confidentialWriteCheck(domain, req, res)) {
      next();
    }
  };
}
