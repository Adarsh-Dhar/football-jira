export function toValidDate(value: string | Date): Date {
  const date = value instanceof Date
    ? new Date(value.getTime())
    : new Date(value);

  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid date");
  }

  return date;
}

export function formatDate(
  value: string | Date,
  locale = "en-GB",
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
  },
): string {
  return new Intl.DateTimeFormat(locale, options)
    .format(toValidDate(value));
}

export function compareDates(
  first: string | Date,
  second: string | Date,
): number {
  const a = toValidDate(first).getTime();
  const b = toValidDate(second).getTime();

  return a === b ? 0 : a < b ? -1 : 1;
}

export function isDateInRange(
  value: string | Date,
  start: string | Date,
  end: string | Date,
): boolean {
  const date = toValidDate(value).getTime();

  return (
    date >= toValidDate(start).getTime() &&
    date <= toValidDate(end).getTime()
  );
}

export function addDays(
  value: string | Date,
  days: number,
): Date {
  if (!Number.isInteger(days)) {
    throw new Error("days must be an integer");
  }

  const date = toValidDate(value);
  date.setUTCDate(date.getUTCDate() + days);

  return date;
}

export function startOfUtcDay(value: string | Date): Date {
  const date = toValidDate(value);

  return new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  ));
}

export function endOfUtcDay(value: string | Date): Date {
  const start = startOfUtcDay(value);

  return new Date(start.getTime() + 86_400_000 - 1);
}
