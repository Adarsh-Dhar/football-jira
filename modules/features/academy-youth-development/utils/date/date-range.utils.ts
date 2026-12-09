import { toValidDate } from "./date.utils.ts";

export interface DateRange {
  start: Date;
  end: Date;
}

export function createDateRange(
  start: string | Date,
  end: string | Date,
): DateRange {
  const range = {
    start: toValidDate(start),
    end: toValidDate(end),
  };

  if (range.start > range.end) {
    throw new Error("Range start must not be after range end");
  }

  return range;
}

export function overlapsDateRange(
  first: DateRange,
  second: DateRange,
): boolean {
  return (
    first.start <= second.end &&
    second.start <= first.end
  );
}

export function containsDate(
  range: DateRange,
  value: string | Date,
): boolean {
  const date = toValidDate(value);

  return date >= range.start && date <= range.end;
}

export function splitDateRangeByDays(
  range: DateRange,
): DateRange[] {
  const result: DateRange[] = [];

  let cursor = new Date(range.start);

  while (cursor <= range.end) {
    const next = new Date(cursor);
    next.setUTCDate(next.getUTCDate() + 1);

    const dayEnd = new Date(next.getTime() - 1);

    result.push({
      start: new Date(cursor),
      end:
        dayEnd > range.end
          ? new Date(range.end)
          : dayEnd,
    });

    cursor = next;
  }

  return result;
}
