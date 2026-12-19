// Forge Invocation Token (FIT) verification.
//
// Forge Remote calls arrive at this backend with a FIT in the
// Authorization header. The token is a JWT signed by Atlassian;
// it must be verified against Atlassian's JWKS with the correct
// issuer ("forge/invocation-token") and this app's ARI as the
// audience before any protected route may trust the identity
// claims inside it.
//
// Reference: https://developer.atlassian.com/platform/forge/remote/essentials/
import {
  createRemoteJWKSet,
  jwtVerify,
} from "jose";

const APP_ID = process.env.FORGE_APP_ID;

const JWKS_URL =
  process.env.FORGE_JWKS_URL ??
  "https://forge.cdn.prod.atlassian-dev.net/.well-known/jwks.json";

// Remote JWKS is fetched lazily and cached by jose; keys rotate
// without a redeploy.
const JWKS = createRemoteJWKSet(new URL(JWKS_URL));

interface ForgeAppClaim {
  id?: string;
  installationId?: string;
  installation?: {
    id?: string;
    contexts?: Array<{
      name?: string;
      cloudId?: string;
    }>;
  };
  environment?: {
    type?: string;
    id?: string;
  };
}

interface ForgeContextClaim {
  cloudId?: string;
}

export interface ForgeInvocationContext {
  appId: string;
  installationId: string;
  cloudId: string;
  accountId: string;
  environment?: string;
}

export class InvalidForgeInvocationTokenError extends Error {
  constructor(message = "Invalid Forge Invocation Token") {
    super(message);
    this.name = "InvalidForgeInvocationTokenError";
  }
}

export async function verifyForgeInvocationToken(
  token: string,
  options: { requirePrincipal?: boolean } = {},
): Promise<ForgeInvocationContext> {
  const requirePrincipal = options.requirePrincipal ?? true;
  if (!APP_ID) {
    throw new Error("FORGE_APP_ID is not configured");
  }

  if (!token) {
    throw new InvalidForgeInvocationTokenError(
      "Forge Invocation Token is missing",
    );
  }

  let payload;

  try {
    const verified = await jwtVerify(
      token,
      JWKS,
      {
        issuer: "forge/invocation-token",
        audience: APP_ID,
        // FIT tokens are short-lived (~25s) but Forge's remote
        // proxy can delay or retry delivery well past expiry.
        // Observed invocations arrived ~80s after issuance, so
        // allow a generous skew window. The FIT carries identity
        // claims only (no OAuth tokens), so a wider replay window
        // is an acceptable trade-off for this app.
        clockTolerance: "2m",
      },
    );

    payload = verified.payload;
  } catch (error) {
    // Log the jose error for diagnosis (never the token).
    console.error(
      "[forge] FIT verification failed:",
      error instanceof Error ? error.message : error,
    );
    throw new InvalidForgeInvocationTokenError();
  }

  const app = payload.app as ForgeAppClaim | undefined;
  const context = payload.context as ForgeContextClaim | undefined;

  if (!app || app.id !== APP_ID) {
    console.error(
      "[forge] FIT app claim mismatch:",
      JSON.stringify({ appId: app?.id, expected: APP_ID }),
    );
    throw new InvalidForgeInvocationTokenError(
      "Forge app ID does not match",
    );
  }

  const installationId = app.installationId ?? app.installation?.id;
  const cloudId =
    context?.cloudId ??
    app.installation?.contexts?.find((item) => item.name === "jira")
      ?.cloudId;
  const accountId =
    typeof payload.principal === "string" ? payload.principal : undefined;

  if (!installationId || !cloudId || (requirePrincipal && !accountId)) {
    console.error(
      "[forge] FIT missing identity claims:",
      JSON.stringify({
        hasInstallationId: Boolean(installationId),
        hasCloudId: Boolean(cloudId),
        hasAccountId: Boolean(accountId),
        payloadKeys: Object.keys(payload),
      }),
    );
    throw new InvalidForgeInvocationTokenError(
      "Required Forge identity claims are missing",
    );
  }

  return {
    appId: app.id,
    installationId,
    cloudId,
    accountId: accountId ?? "",
    environment: app.environment?.type,
  };
}

/**
 * Verifies a FIT on an app-level call (Jira product events). Events
 * are not made on behalf of a user, so no principal is required -
 * but the signature, issuer, audience, installation and cloud id are
 * still all verified.
 */
export function verifyForgeSystemInvocation(
  token: string,
): Promise<ForgeInvocationContext> {
  return verifyForgeInvocationToken(token, { requirePrincipal: false });
}
