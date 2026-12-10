/** ISO-8601 serialisation helpers shared by services. */
export function toIsoString(
  value: string | Date | null | undefined,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function sameInstant(
  a: string | Date | null | undefined,
  b: string | Date | null | undefined,
): boolean {
  const left = toIsoString(a);
  const right = toIsoString(b);
  if (left === null || right === null) {
    return left === right;
  }
  return new Date(left).getTime() === new Date(right).getTime();
}

/** `YYYY-MM-DD` date comparison helpers for date columns. */
export function isValidDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}
