export type ReportPeriod =
  | "week"
  | "month"
  | "quarter"
  | "season";

export interface ReportRange {
  startInclusive: Date;
  endExclusive: Date;
}

export function getReportRange(
  period: ReportPeriod,
  referenceDate = new Date(),
  seasonStartMonth = 7,
): ReportRange {
  const date = new Date(referenceDate);

  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid reference date");
  }

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();

  if (
    !Number.isInteger(seasonStartMonth) ||
    seasonStartMonth < 1 ||
    seasonStartMonth > 12
  ) {
    throw new Error("seasonStartMonth must be from 1 to 12");
  }

  if (period === "week") {
    const start = new Date(Date.UTC(year, month, date.getUTCDate()));
    const mondayOffset = (start.getUTCDay() + 6) % 7;

    start.setUTCDate(start.getUTCDate() - mondayOffset);

    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);

    return {
      startInclusive: start,
      endExclusive: end,
    };
  }

  if (period === "month") {
    return {
      startInclusive: new Date(Date.UTC(year, month, 1)),
      endExclusive: new Date(Date.UTC(year, month + 1, 1)),
    };
  }

  if (period === "quarter") {
    const quarterStartMonth = Math.floor(month / 3) * 3;

    return {
      startInclusive: new Date(
        Date.UTC(year, quarterStartMonth, 1),
      ),
      endExclusive: new Date(
        Date.UTC(year, quarterStartMonth + 3, 1),
      ),
    };
  }

  const seasonStartIndex = seasonStartMonth - 1;
  const startYear =
    month >= seasonStartIndex ? year : year - 1;

  return {
    startInclusive: new Date(
      Date.UTC(startYear, seasonStartIndex, 1),
    ),
    endExclusive: new Date(
      Date.UTC(startYear + 1, seasonStartIndex, 1),
    ),
  };
}
