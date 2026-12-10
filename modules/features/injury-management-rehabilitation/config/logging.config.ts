import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

/** Logging policy; the logger implementation lives in utils/. */
export const loggingConfig = {
  level: env().LOG_LEVEL ?? "info",

  format: env().LOG_FORMAT ?? "json",

  redactPaths: [
    "*.password",
    "*.token",
    "*.authorization",
    "*.diagnosis",
    "*.clinicalNote",
  ] as const,

  request: {
    includeRequestId: true,
    includeClubId: true,
    includeActorId: true,
  },

  service: appConfig.name,
} as const;

export type LoggingConfig = typeof loggingConfig;
