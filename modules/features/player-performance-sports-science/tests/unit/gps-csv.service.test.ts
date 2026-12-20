import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GpsCsvService } from "../../services/gps-csv.service.ts";

const CLUB = "club-1";

function service() {
  return new GpsCsvService(new FakeSqlClient());
}

describe("GpsCsvService.parse - long format", () => {
  it("parses the documented long format", async () => {
    const csv = [
      "externalAthleteId,externalSessionId,sessionDate,metricKey,metricValue,metricUnit,source",
      "gps-001,sess-1,2025-03-01,total_distance,5200,m,catapult",
      "gps-002,,2025-03-01,sprint_distance,30,m,",
    ].join("\n");
    const result = await service().parse(CLUB, { csv, source: "test" });
    assert.equal(result.format, "long");
    assert.equal(result.rows.length, 2);
    assert.equal(result.rows[0]!.metricKey, "total_distance");
    assert.equal(result.rows[0]!.metricValue, 5200);
    assert.equal(result.rows[0]!.metricUnit, "m");
    // Missing source falls back to the import source.
    assert.equal(result.rows[1]!.source, "test");
  });

  it("handles quoted commas and CRLF in long files", async () => {
    const csv =
      'athlete id,date,metric,value,unit,note\r\n"ath,1","2025-01-05","total_distance","1,234.5","m","x"\r\n';
    const result = await service().parse(CLUB, {
      csv,
      source: "s",
      columnMapping: {
        externalAthleteId: "athlete id",
        sessionDate: "date",
        metricKey: "metric",
        metricValue: "value",
        metricUnit: "unit",
      },
    });
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0]!.externalAthleteId, "ath,1");
    assert.equal(result.rows[0]!.metricValue, 1234.5);
  });

  it("reports unmapped required columns instead of guessing", async () => {
    const csv = "foo,bar\n1,2\n";
    const result = await service().parse(CLUB, { csv, source: "s" });
    assert.equal(result.rows.length, 0);
    assert.ok(result.issues.some((i) => i.reason.includes("externalAthleteId") || i.reason.includes("not mapped")));
  });

  it("flags bad rows without dropping the good ones", async () => {
    const csv = [
      "externalAthleteId,sessionDate,metricKey,metricValue",
      "gps-1,,total_distance,100",
      "gps-2,2025-01-01,total_distance,abc",
      "gps-3,2025-01-01,sprint_distance,25",
    ].join("\n");
    const result = await service().parse(CLUB, { csv, source: "s" });
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0]!.externalAthleteId, "gps-3");
    assert.equal(result.issues.length, 2);
  });

  it("extracts inline units from values like '5200 m'", async () => {
    const csv = [
      "externalAthleteId,sessionDate,metricKey,metricValue",
      "gps-1,2025-01-01,total_distance,5200 m",
    ].join("\n");
    const result = await service().parse(CLUB, { csv, source: "s" });
    assert.equal(result.rows[0]!.metricValue, 5200);
    assert.equal(result.rows[0]!.metricUnit, "m");
  });
});

describe("GpsCsvService.parse - wide format", () => {
  it("expands one row per athlete into per-metric observations", async () => {
    const csv = [
      "externalAthleteId,sessionDate,total_distance,max_speed,player_load",
      "gps-9,2025-02-01,9000,28.4,145",
    ].join("\n");
    const result = await service().parse(CLUB, {
      csv,
      source: "catapult",
      format: "wide",
    });
    assert.equal(result.format, "wide");
    assert.equal(result.rows.length, 3);
    const keys = result.rows.map((r) => r.metricKey).sort();
    assert.deepEqual(keys, ["max_speed", "player_load", "total_distance"]);
    assert.ok(result.rows.every((r) => r.externalAthleteId === "gps-9"));
  });

  it("skips empty optional metric cells", async () => {
    const csv = [
      "externalAthleteId,sessionDate,total_distance,sprint_distance",
      "gps-9,2025-02-01,9000,",
    ].join("\n");
    const result = await service().parse(CLUB, {
      csv,
      source: "s",
      format: "wide",
    });
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0]!.metricKey, "total_distance");
  });

  it("uses profile column mappings for provider-specific headers", async () => {
    const csv = [
      "Athlete Code,Date,Distance Covered,Top Speed",
      "gps-7,2025-03-03,8000,27.9",
    ].join("\n");
    const result = await service().parse(CLUB, {
      csv,
      source: "statsports",
      format: "wide",
      columnMapping: {
        externalAthleteId: "Athlete Code",
        sessionDate: "Date",
        total_distance: "Distance Covered",
        max_speed: "Top Speed",
      },
    });
    assert.equal(result.rows.length, 2);
    assert.ok(result.rows.every((r) => r.externalAthleteId === "gps-7"));
  });

  it("reports unmapped columns so admins can fix the profile", async () => {
    const csv = [
      "externalAthleteId,sessionDate,total_distance,weird_col",
      "gps-9,2025-02-01,9000,zzz",
    ].join("\n");
    const result = await service().parse(CLUB, {
      csv,
      source: "s",
      format: "wide",
    });
    assert.ok(result.unmappedColumns.includes("weird_col"));
  });
});
