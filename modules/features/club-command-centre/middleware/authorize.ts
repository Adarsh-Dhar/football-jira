import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { HttpError } from "../errors/app-error.ts";
import type { AuthPrincipal } from "./authenticate.ts";

/**
 * Returns true when the authenticated principal holds the
 * permission. Extend this (or replace via configurePolicy)
 * when role-to-permission mapping lives in the identity
 * provider rather than the token.
 */
export type PermissionChecker = (
  principal: AuthPrincipal,
  permission: string,
) => boolean;

let permissionChecker: PermissionChecker = defaultChecker;

function defaultChecker(
  principal: AuthPrincipal,
  permission: string,
): boolean {
  return (principal.permissions ?? []).includes(permission);
}

/**
 * Register a custom permission resolver (e.g. one that maps
 * roles to permissions server-side) at startup.
 */
export function configureAuthorization(
  checker: PermissionChecker,
): void {
  permissionChecker = checker;
}

function requirePermissions(
  permissions: string[],
  mode: "all" | "any",
) {
  const guard = (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void => {
    const principal = req.auth;

    if (!principal) {
      next(new HttpError(401, "Authentication required"));
      return;
    }

    const granted =
      mode === "all"
        ? permissions.every((p) =>
            permissionChecker(principal, p),
          )
        : permissions.some((p) =>
            permissionChecker(principal, p),
          );

    if (!granted) {
      next(
        new HttpError(
          403,
          `Missing required permission: ${permissions.join(
            mode === "all" ? " + " : " or ",
          )}`,
        ),
      );
      return;
    }

    next();
  };

  // Tag so route audits can prove every endpoint is guarded.
  (guard as unknown as Record<string, unknown>)[
    "isClubCommandCentrePermissionGuard"
  ] = true;
  return guard;
}

export function requirePermission(permission: string) {
  return requirePermissions([permission], "all");
}

export function requireAnyPermission(
  ...permissions: string[]
) {
  return requirePermissions(permissions, "any");
}
