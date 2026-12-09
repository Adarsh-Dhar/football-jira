import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { HttpError } from "../errors/app-error.ts";

export interface ConsentCheckInput {
  playerId: string;
  consentType: string;
  purpose: string;
  version?: string;
  clubId?: string;
}

export type ConsentChecker = (
  input: ConsentCheckInput,
) => Promise<boolean>;

/**
 * Fails closed: until a consent service is configured,
 * any route guarded by requireGuardianConsent denies.
 */
let consentChecker: ConsentChecker | null = null;

export function configureConsentService(
  checker: ConsentChecker,
): void {
  consentChecker = checker;
}

function resolvePlayerId(req: Request): string | null {
  const fromParam = req.params.playerId;
  const fromBody = req.body?.playerId;
  const fromQuery = req.query.playerId;

  const candidate =
    (typeof fromParam === "string" && fromParam) ||
    (typeof fromBody === "string" && fromBody) ||
    (typeof fromQuery === "string" && fromQuery) ||
    null;

  return candidate && candidate.trim().length > 0
    ? candidate.trim()
    : null;
}

/**
 * Verifies a valid guardian consent record exists for the
 * operation. Supply the consent type and purpose the legal
 * basis requires - not every operation needs consent.
 */
export function requireGuardianConsent(input: {
  consentType: string;
  purpose: string;
  version?: string;
}) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const playerId = resolvePlayerId(req);

      if (!playerId) {
        throw new HttpError(
          400,
          "Consent check requires a playerId",
        );
      }

      if (!consentChecker) {
        throw new HttpError(
          403,
          "Consent verification is not configured",
        );
      }

      const granted = await consentChecker({
        playerId,
        consentType: input.consentType,
        purpose: input.purpose,
        version: input.version,
        clubId: req.clubId ?? req.auth?.clubId,
      });

      if (!granted) {
        throw new HttpError(
          403,
          `Required ${input.consentType} consent is missing or invalid`,
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
