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
    "culture.all-clubs",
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
 * Note: this is one layer of tenant isolation - every
 * repository query must still enforce clubId.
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

      if (!isUuid(clubId)) {

        throw new HttpError(400, "Club id must be a UUID");

      }

      req.clubId = clubId;

      runWithClubContext(clubId, () => next(), principal.userId);
    } catch (error) {
      next(error);
    }
  };
}
