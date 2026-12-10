import { z } from "zod";

/**
 * Central environment schema for the dependency-engine
 * backend. The module shares the Academy-owned Postgres pool
 * and auth providers, so only dependency-engine-specific
 * variables are declared here.
 */
const boolish = z
  .enum(["true", "false", "1", "0", "yes", "no", "on", "off"])
  .optional()
  .transform((value) =>
    value === undefined
      ? undefined
      : ["true", "1", "yes", "on"].includes(value.toLowerCase()),
  );

const positiveInt = z.coerce.number().int().positive();

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DEFAULT_TIME_ZONE: z.string().min(1).default("UTC"),

  // Job system
  DEPENDENCY_ENGINE_JOBS_ENABLED: boolish,
  DEPENDENCY_ENGINE_JOBS_POLLING_INTERVAL_MS: positiveInt.optional(),

  // Outbox relay
  DEPENDENCY_ENGINE_OUTBOX_BATCH_SIZE: positiveInt.optional(),
  DEPENDENCY_ENGINE_OUTBOX_LEASE_MS: positiveInt.optional(),
  DEPENDENCY_ENGINE_OUTBOX_MAX_ATTEMPTS: positiveInt.optional(),

  // Feature flags
  FEATURE_DEPENDENCY_ENGINE: boolish,

  // Logging
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .optional(),
});

export type DependencyEngineEnv = z.infer<typeof envSchema>;

export function parseEnv(
  source: NodeJS.ProcessEnv = process.env,
): DependencyEngineEnv {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `Invalid environment configuration:\n${issues}`,
    );
  }

  return result.data;
}

let cached: DependencyEngineEnv | null = null;

/**
 * Parsed environment, validated once per process. Call
 * parseEnv() directly in tests.
 */
export function env(): DependencyEngineEnv {
  cached ??= parseEnv();
  return cached;
}
