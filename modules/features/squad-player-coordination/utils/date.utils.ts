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

export function toIsoDate(
  value: string | Date | null | undefined,
): string | null {
  const text = toIsoString(value);
  return text === null ? null : text.slice(0, 10);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayIso(): string {
  return nowIso().slice(0, 10);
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
