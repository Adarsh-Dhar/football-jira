import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

/**
 * HTTP security policy: CORS, trusted origins and security
 * headers. Applied by the host application's middleware
 * stack; kept here so the Academy module owns its policy.
 */
export const securityConfig = {
  cors: {
    allowedOrigins:
      env()
        .CORS_ALLOWED_ORIGINS?.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean) ?? [],

    credentials: true,

    allowedMethods: [
      "GET",
      "POST",
      "PATCH",
      "PUT",
      "DELETE",
      "OPTIONS",
    ] as const,
  },

  headers: {
    contentSecurityPolicy: false, // API-only module
    hsts: appConfig.environment === "production",
    frameOptions: "DENY",
    noSniff: true,
    referrerPolicy: "no-referrer",
  },

  // Safeguarding endpoints get stricter treatment.
  safeguarding: {
    auditAllAccess: true,
    restrictToRoles: [
      "safeguarding_officer",
      "academy_director",
      "club_admin",
    ] as const,
  },
} as const;

export type SecurityConfig = typeof securityConfig;
