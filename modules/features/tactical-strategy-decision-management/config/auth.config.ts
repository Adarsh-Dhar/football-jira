import { env } from "./env.ts";

/**
 * Authentication policy values. The token verifier itself is
 * injected via middleware/configureAuthentication.
 */
export const authConfig = {
  provider: "external-token-verifier",

  token: {
    issuer: env().AUTH_TOKEN_ISSUER,
    audience: env().AUTH_TOKEN_AUDIENCE,
    accessTokenTtlSeconds:
      env().AUTH_ACCESS_TOKEN_TTL_SECONDS ?? 900,
  },

  session: {
    ttlSeconds: env().AUTH_SESSION_TTL_SECONDS ?? 28_800,
  },
} as const;

export type AuthConfig = typeof authConfig;
