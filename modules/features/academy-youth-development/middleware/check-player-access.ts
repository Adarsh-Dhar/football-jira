import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { HttpError } from "../errors/app-error.ts";
import type { AuthPrincipal } from "./authenticate.ts";

export type PlayerAccessChecker = (
  principal: AuthPrincipal,
  playerId: string,
  req: Request,
) => Promise<boolean> | boolean;

/**
 * Default resource scoping:
 * - Staff holding academy.players.read pass.
 * - Guardian principals are denied here; guardian access
 *   flows through check-guardian-access instead.
 * - Everyone else is denied (fail closed).
 */
const defaultChecker: PlayerAccessChecker = (
  principal,
) =>
  !principal.guardianId &&
  (principal.permissions ?? []).some((p) =>
    p.startsWith("academy.players."),
  );

let playerAccessChecker: PlayerAccessChecker =
  defaultChecker;

export function configurePlayerAccess(
  checker: PlayerAccessChecker,
): void {
  playerAccessChecker = checker;
}

export function requirePlayerAccess(
  paramName = "playerId",
) {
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

      const rawParam = req.params[paramName];
      const playerId =
        typeof rawParam === "string" ? rawParam : undefined;

      if (!playerId) {
        throw new HttpError(
          400,
          `Missing :${paramName} route parameter`,
        );
      }

      const allowed = await playerAccessChecker(
        principal,
        playerId,
        req,
      );

      if (!allowed) {
        throw new HttpError(
          403,
          "You do not have access to this player record",
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
