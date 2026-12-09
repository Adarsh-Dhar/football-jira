import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

/**
 * Logging configuration. The logger implementation lives in
 * utils/; this file only declares policy.
 */
export const loggingConfig = {
  level: env().LOG_LEVEL ?? "info",

  format: env().LOG_FORMAT ?? "json",

  // Redact fields that may contain child or guardian PII.
  redactPaths: [
    "*.password",
    "*.token",
    "*.authorization",
    "*.dateOfBirth",
    "*.medicalNotes",
    "*.safeguardingDetails",
  ] as const,

  request: {
    includeRequestId: true,
    includeClubId: true,
    includeActorId: true,
  },

  service: appConfig.name,
} as const;

export type LoggingConfig = typeof loggingConfig;
