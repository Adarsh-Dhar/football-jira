import { randomUUID } from "node:crypto";

export function createId(): string {
  return randomUUID();
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    .test(value);
}

export function requireUuid(
  value: string,
  fieldName = "id",
): string {
  if (!isUuid(value)) {
    throw new Error(`${fieldName} must be a valid UUID`);
  }

  return value;
}
