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
import type { NextFunction, Request, Response } from "express";
import { filterConfidentialFields } from "./field-policy.ts";

interface AuthPrincipal {
  permissions?: string[];
}

export function confidentialFieldFilter(domain: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const permissions =
      (req as Request & { auth?: AuthPrincipal }).auth?.permissions ??
      [];
    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) =>
      originalJson(
        filterConfidentialFields(domain, body, permissions),
      )) as Response["json"];
    next();
  };
}
