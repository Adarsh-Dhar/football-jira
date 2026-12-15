import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  isUuid,
  runWithClubContext,
} from "../../../shared/database/context.ts";
import type { AuthPrincipal } from "./authenticate.ts";

export type ClubAccessChecker = (
  principal: AuthPrincipal,
  clubId: string,
) => Promise<boolean> | boolean;

/**
 * Default: the principal must explicitly belong to the club
 * via clubId/clubIds, or hold the cross-club permission.
 * Replace with a membership-service lookup for production.
 */
const defaultChecker: ClubAccessChecker = (
  principal,
  clubId,
) =>
  principal.clubId === clubId ||
  (principal.clubIds ?? []).includes(clubId) ||
  (principal.permissions ?? []).includes(
    "academy.all-clubs",
  );

let clubAccessChecker: ClubAccessChecker = defaultChecker;

export function configureClubAccess(
  checker: ClubAccessChecker,
): void {
  clubAccessChecker = checker;
}

function resolveClubId(req: Request): string | null {
  const fromParam = req.params.clubId;
  const fromQuery = req.query.clubId;
  const fromHeader = req.headers["x-club-id"];

  const candidate =
    (typeof fromParam === "string" && fromParam) ||
    (typeof fromQuery === "string" && fromQuery) ||
    (typeof fromHeader === "string" && fromHeader) ||
    req.auth?.clubId ||
    null;

  return candidate && candidate.trim().length > 0
    ? candidate.trim()
    : null;
}

/**
 * Resolves the club boundary for the request and verifies the
 * authenticated user may access it. Attaches req.clubId.
 *
 * Tenant isolation has two layers: every repository query still
 * filters on clubId, and Postgres row-level security enforces it
 * again using the context set here.
 */
export function requireClubContext() {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const principal = req.auth;

      if (!principal) {
        throw new HttpError(401, "Authentication required");
      }

      const clubId = resolveClubId(req);

      if (!clubId) {
        throw new HttpError(
          400,
          "Club context could not be determined",
        );
      }

      const allowed = await clubAccessChecker(
        principal,
        clubId,
      );

      if (!allowed) {
        throw new HttpError(
          403,
          "User is not a member of this club",
        );
      }

      // club_id columns are uuid and row-level security compares
      // against it, so anything else can never match a real club.
      if (!isUuid(clubId)) {
        throw new HttpError(400, "Club id must be a UUID");
      }

      req.clubId = clubId;

      // Everything downstream of this middleware (controllers, services,
      // repositories) runs inside the tenant context, so the database
      // adapter can set app.club_id for row-level security. The
      // actor's internal user id rides along as app.actor_user_id
      // for policies that verify WHO is asking (e.g. the Forge
      // access-audit read policy).
      runWithClubContext(clubId, () => next(), principal.userId);
    } catch (error) {
      next(error);
    }
  };
}
