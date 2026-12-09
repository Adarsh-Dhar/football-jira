import { env } from "./env.ts";

/**
 * Authentication and session settings. The token verifier
 * itself is injected via middleware/configureAuthentication;
 * this file only holds non-secret policy values.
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

  passwordPolicy: {
    // Enforced by the identity provider; mirrored here so
    // policies can reference the same expectations.
    minLength: 12,
  },
} as const;

export type AuthConfig = typeof authConfig;
