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

export async function verifyForgeInvocationToken(
  token: string,
): Promise<ForgeInvocationContext> {
  if (!APP_ID) {
    throw new Error("FORGE_APP_ID is not configured");
  }

  if (!token) {
    throw new Error("Forge Invocation Token is missing");
  }

  const { payload } = await jwtVerify(token, JWKS, {
    issuer: "forge/invocation-token",
    audience: APP_ID,
  });

  const app = payload.app as ForgeAppClaim | undefined;
  const context = payload.context as ForgeContextClaim | undefined;

  if (!app || app.id !== APP_ID) {
    throw new Error("Forge application ID does not match");
  }

  const installationId = app.installationId ?? app.installation?.id;
  const cloudId =
    context?.cloudId ??
    app.installation?.contexts?.find((item) => item.name === "jira")
      ?.cloudId;
  const accountId =
    typeof payload.principal === "string" ? payload.principal : undefined;

  if (!installationId || !cloudId || !accountId) {
    throw new Error(
      "Forge invocation is missing required identity context",
    );
  }

  return {
    appId: app.id,
    installationId,
    cloudId,
    accountId,
    environment: app.environment?.type,
  };
}
