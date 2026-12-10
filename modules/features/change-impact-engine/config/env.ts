import { z } from "zod";

/**
 * Central environment schema for the change-impact-engine
 * backend. Validates shape at startup; secrets stay in the
 * environment and are never stored here.
 */
const optionalNonEmpty = z.string().trim().min(1).optional();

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
  PORT: z.coerce.number().int().min(1).max(65535).optional(),
  DEFAULT_TIME_ZONE: z.string().min(1).default("UTC"),

  DATABASE_URL: optionalNonEmpty,
  DATABASE_POOL_SIZE: positiveInt.optional(),
  DATABASE_CONNECTION_TIMEOUT_MS: positiveInt.optional(),
  DATABASE_SSL: boolish,

  IMPACT_API_PREFIX: z.string().min(1).optional(),

  // Auth
  AUTH_TOKEN_ISSUER: optionalNonEmpty,
  AUTH_TOKEN_AUDIENCE: optionalNonEmpty,
  AUTH_ACCESS_TOKEN_TTL_SECONDS: positiveInt.optional(),

  IMPACT_JOBS_ENABLED: boolish,
  IMPACT_OUTBOX_RELAY_ENABLED: boolish,
});

export type ImpactEnv = z.infer<typeof envSchema>;

export function parseEnv(
  source: NodeJS.ProcessEnv = process.env,
): ImpactEnv {
  return envSchema.parse(source);
}

export const env: ImpactEnv = parseEnv();
