import { z } from "zod";

/**
 * Central environment schema for the department-management
 * backend. The module shares the academy database pool -
 * only connection-level variables are validated here.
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

  DEPT_API_PREFIX: z.string().min(1).optional(),

  DEPT_JOBS_ENABLED: boolish,

  // Logging
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .optional(),
  LOG_FORMAT: z.enum(["json", "pretty"]).optional(),

  // Security
  CORS_ALLOWED_ORIGINS: optionalNonEmpty,
  TRUST_PROXY: boolish,
});

export type DepartmentManagementEnv = z.infer<typeof envSchema>;

export function parseEnv(
  source: NodeJS.ProcessEnv = process.env,
): DepartmentManagementEnv {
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

let cached: DepartmentManagementEnv | null = null;

/**
 * Parsed environment, validated once per process. Imported by
 * config modules; call parseEnv() directly in tests.
 */
export function env(): DepartmentManagementEnv {
  cached ??= parseEnv();
  return cached;
}
