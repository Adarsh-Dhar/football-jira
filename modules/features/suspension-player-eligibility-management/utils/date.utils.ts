/** ISO-8601 / date helpers shared by services. */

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

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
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

/** True when `date` (YYYY-MM-DD) falls inside [startsOn, endsOn]. */
export function withinDateRange(
  date: string,
  startsOn: string | null | undefined,
  endsOn: string | null | undefined,
): boolean {
  if (startsOn && date < startsOn) {
    return false;
  }
  if (endsOn && date > endsOn) {
    return false;
  }
  return true;
}
