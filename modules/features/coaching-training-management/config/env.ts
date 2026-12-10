import { z } from "zod";

/**
 * Central environment schema for the coaching-training
 * management backend. Validates shape at startup; secrets stay
 * in the environment.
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

const port = z.coerce.number().int().min(1).max(65535);
const positiveInt = z.coerce.number().int().positive();

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: port.optional(),
  DEFAULT_TIME_ZONE: z.string().min(1).default("UTC"),

  DATABASE_URL: optionalNonEmpty,
  DATABASE_POOL_SIZE: positiveInt.optional(),
  DATABASE_CONNECTION_TIMEOUT_MS: positiveInt.optional(),
  DATABASE_SSL: boolish,

  COACH_API_PREFIX: z.string().min(1).optional(),

  AUTH_TOKEN_ISSUER: optionalNonEmpty,
  AUTH_TOKEN_AUDIENCE: optionalNonEmpty,
  AUTH_ACCESS_TOKEN_TTL_SECONDS: positiveInt.optional(),
  AUTH_SESSION_TTL_SECONDS: positiveInt.optional(),

  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .optional(),
  LOG_FORMAT: z.enum(["json", "pretty"]).optional(),

  CORS_ALLOWED_ORIGINS: optionalNonEmpty,
  TRUST_PROXY: boolish,

  FEATURE_COACH_JOBS: boolish,
  FEATURE_SESSION_EVENTS: boolish,
  CALENDAR_PROVIDER: optionalNonEmpty,
  GOOGLE_CALENDAR_ID: optionalNonEmpty,
});

export type CoachingTrainingEnv = z.infer<typeof envSchema>;

export function parseEnv(
  source: NodeJS.ProcessEnv = process.env,
): CoachingTrainingEnv {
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

let cached: CoachingTrainingEnv | null = null;

/** Parsed environment, validated once per process. */
export function env(): CoachingTrainingEnv {
  cached ??= parseEnv();
  return cached;
}
