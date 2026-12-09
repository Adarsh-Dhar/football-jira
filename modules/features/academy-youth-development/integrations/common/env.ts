import { IntegrationNotConfiguredError } from "./errors.ts";

export function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function requiredEnv(
  name: string,
  provider = "environment",
): string {
  const value = optionalEnv(name);

  if (!value) {
    throw new IntegrationNotConfiguredError(provider, [name]);
  }

  return value;
}

export function numberEnv(
  name: string,
  fallback: number,
): number {
  const raw = optionalEnv(name);

  if (!raw) {
    return fallback;
  }

  const parsed = Number(raw);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive number`);
  }

  return parsed;
}

export function boolEnv(
  name: string,
  fallback = false,
): boolean {
  const raw = optionalEnv(name);

  if (!raw) {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}
