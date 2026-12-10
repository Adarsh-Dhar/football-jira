import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

/** HTTP security policy owned by this module. */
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

  // Restricted resources (workload/fatigue data) get stricter audit.
  restricted: {
    auditAllAccess: true,
    permissionPrefix: "perf.restricted.",
  },
} as const;

export type SecurityConfig = typeof securityConfig;
