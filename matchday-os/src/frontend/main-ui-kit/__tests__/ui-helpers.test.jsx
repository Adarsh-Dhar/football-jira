import { describe, expect, it } from "vitest";
import { safeText, formatDate, normaliseError } from "../components/shared/text";

describe("safeText", () => {
  it("returns em dash for empty values", () => {
    expect(safeText(null)).toBe("—");
    expect(safeText(undefined)).toBe("—");
    expect(safeText("")).toBe("—");
  });

  it("truncates long values", () => {
    const long = "x".repeat(100);
    const out = safeText(long, 10);
    expect(out.length).toBe(10);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("formatDate", () => {
  it("formats ISO datetimes", () => {
    expect(formatDate("2025-01-15T10:30:00Z")).not.toBe("—");
  });

  it("formats date-only strings", () => {
    expect(formatDate("2025-01-15")).toContain("2025");
  });

  it("returns dash for missing values", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("")).toBe("—");
  });

  it("falls back to safe text for unparseable values", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });
});

describe("normaliseError", () => {
  it("maps known statuses", () => {
    expect(normaliseError({ status: 401 })).toContain("session");
    expect(normaliseError({ status: 403 })).toContain("permission");
    expect(normaliseError({ status: 404 })).toContain("not available");
    expect(normaliseError({ status: 500 })).toContain("error");
  });

  it("falls back to error message", () => {
    expect(normaliseError({ message: "boom" })).toBe("boom");
    expect(normaliseError({})).toBe("An unexpected error occurred.");
  });
});
