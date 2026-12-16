import { describe, expect, it } from "vitest";
import { parseGpsCsv } from "../components/performance/gps-import-utils";

const HEADER =
  "externalAthleteId,externalSessionId,sessionDate,metricKey,metricValue,metricUnit,source";

describe("parseGpsCsv", () => {
  it("parses a well-formed CSV into observation rows", () => {
    const csv = [
      HEADER,
      "gps-001,sess-1,2025-03-01,total_distance,5200,m,catapult",
      "gps-002,sess-1,2025-03-01,high_speed_distance,1400,m,catapult",
    ].join("\n");
    const { rows, errors } = parseGpsCsv(csv);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      externalAthleteId: "gps-001",
      externalSessionId: "sess-1",
      sessionDate: "2025-03-01",
      metricKey: "total_distance",
      metricValue: 5200,
      metricUnit: "m",
      source: "catapult",
    });
  });

  it("rejects files missing required columns", () => {
    const { rows, errors } = parseGpsCsv("a,b\n1,2");
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("Missing required column");
  });

  it("rejects non-numeric metric values and bad dates", () => {
    const csv = [
      HEADER,
      "gps-001,,not-a-date,total_distance,5200,m,",
      "gps-002,,2025-03-01,total_distance,abc,m,",
      "gps-003,,2025-03-01,total_distance,100,m,",
    ].join("\n");
    const { rows, errors } = parseGpsCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].externalAthleteId).toBe("gps-003");
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain("sessionDate");
    expect(errors[1]).toContain("metricValue");
  });

  it("handles empty input and blank lines", () => {
    expect(parseGpsCsv("").errors[0]).toContain("empty");
    const csv = [HEADER, "", "gps-9,,2025-01-01,sprint_distance,30,m,"].join(
      "\n",
    );
    const { rows } = parseGpsCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].externalSessionId).toBeUndefined();
  });
});
