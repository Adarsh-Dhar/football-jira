import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { HttpError } from "../errors/app-error.ts";
import type { AuthPrincipal } from "./authenticate.ts";

export interface GuardianRelationshipContext {
  guardianId?: string;
  playerId?: string;
}

export type GuardianAccessChecker = (
  principal: AuthPrincipal,
  context: GuardianRelationshipContext,
  req: Request,
) => Promise<boolean> | boolean;

/**
 * Default scoping:
 * - Staff holding academy.guardians.read or
 *   academy.players.read pass.
 * - Guardian principals are denied unless a relationship
 *   checker is configured and confirms the link.
 */
const defaultChecker: GuardianAccessChecker = (
  principal,
) =>
  !principal.guardianId &&
  (principal.permissions ?? []).some(
    (p) =>
      p === "academy.guardians.read" ||
      p === "academy.players.read" ||
      p === "academy.guardians.manage",
  );

let guardianAccessChecker: GuardianAccessChecker =
  defaultChecker;

export function configureGuardianAccess(
  checker: GuardianAccessChecker,
): void {
  guardianAccessChecker = checker;
}

export function requireGuardianAccess() {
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

      const context: GuardianRelationshipContext = {
        guardianId:
          req.params.guardianId ??
          (typeof req.body?.guardianId === "string"
            ? req.body.guardianId
            : undefined),
        playerId:
          req.params.playerId ??
          (typeof req.body?.playerId === "string"
            ? req.body.playerId
            : undefined),
      };

      const allowed = await guardianAccessChecker(
        principal,
        context,
        req,
      );

      if (!allowed) {
        throw new HttpError(
          403,
          "You do not have access to this guardian relationship",
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
