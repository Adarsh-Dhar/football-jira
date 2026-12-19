import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { HttpError } from "../errors/app-error.ts";

import { confidentialWriteCheck } from "../../../shared/permissions/index.ts";

/**
 * Identity attached to the request after authentication.
 * Populated by the configured TokenVerifier - never
 * decoded from an unverified token.
 */
export interface AuthPrincipal {
  userId: string;
  clubId?: string;
  clubIds?: string[];
  roles?: string[];
  permissions?: string[];
  guardianId?: string;
  playerIds?: string[];
  /** Atlassian account id proven by the Forge invocation token. */
  atlassianAccountId?: string;
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthPrincipal;
    clubId?: string;
    requestId?: string;
  }
}

export interface TokenVerifier {
  verify(token: string): Promise<AuthPrincipal | null>;
}

const CONFIDENTIAL_DOMAIN = "welfare";

let verifier: TokenVerifier | null = null;

/**
 * Register the identity provider's token verifier once at
 * application startup (see middleware/index.ts usage in the
 * module composition root).
 */
export function configureAuthentication(
  tokenVerifier: TokenVerifier,
): void {
  verifier = tokenVerifier;
}

function extractBearerToken(
  header: string | undefined,
): string | null {
  if (!header) {
    return null;
  }

  const [scheme, token] = header.split(" ", 2);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token ||
    token.trim().length === 0
  ) {
    return null;
  }

  return token.trim();
}

export function authenticate() {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!verifier) {
        throw new HttpError(
          500,
          "Authentication provider is not configured",
        );
      }

      const token = extractBearerToken(
        req.headers.authorization,
      );

      if (!token) {
        throw new HttpError(
          401,
          "Missing or malformed Authorization header",
        );
      }

      const principal = await verifier.verify(token);

      if (!principal?.userId) {
        throw new HttpError(401, "Invalid or expired credentials");
      }

      req.auth = principal;

      // Field-level confidentiality: reject writes that touch
      // registered sensitive fields without the matching
      // restricted permission. Runs here because every domain
      // router applies authenticate() before its handlers.
      if (!confidentialWriteCheck(CONFIDENTIAL_DOMAIN, req, res)) {
        return;
      }
      req.requestId =
        (req.headers["x-request-id"] as string | undefined) ??
        crypto.randomUUID();

      next();
    } catch (error) {
      next(error);
    }
  };
}
