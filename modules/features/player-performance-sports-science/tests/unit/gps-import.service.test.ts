import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GpsImportService } from "../../services/gps-import.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("GpsImportService", () => {
  it("creates a pending GPS import and emits an outbox event", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);

    const gpsImport = await service.create(CLUB, "user-1", {
      source: "gps_tracker",
      sessionRef: "session-42",
    });

    assert.equal(gpsImport.status, "pending");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.gps_import.created"),
    );
  });

  it("walks pending -> processed and blocks further edits", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);

    const created = await service.create(CLUB, "user-1", {
      source: "wearable",
    });

    const processed = await service.update(CLUB, "user-1", created.id, {
      status: "processed",
    });
    assert.equal(processed.status, "processed");

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          source: "other",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          PERF_ERROR_CODES.GPS_IMPORT_INVALID_TRANSITION,
    );
  });

  it("allows failed imports to be retried back to pending", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);

    const created = await service.create(CLUB, "user-1", {
      source: "manual_import",
    });
    await service.update(CLUB, "user-1", created.id, {
      status: "failed",
    });
    const retried = await service.update(CLUB, "user-1", created.id, {
      status: "pending",
    });
    assert.equal(retried.status, "pending");
  });

  // ---------------------------------------------------------------
  // GPS metric import pipeline
  // ---------------------------------------------------------------

  function seedPlayer(db: FakeSqlClient, id = "player-1") {
    db.seed("squad_players", [
      {
        id,
        club_id: CLUB,
        full_name: "Test Player",
        squad_number: 9,
        position: "ST",
        date_of_birth: null,
        nationality: null,
        status: "active",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
    ]);
  }

  const metricRow = {
    externalAthleteId: "ext-athlete-1",
    externalSessionId: "ext-session-1",
    sessionDate: "2026-03-01",
    metricKey: "total_distance",
    metricValue: 8420.5,
    metricUnit: "m",
    source: "gps_tracker",
  };

  it("validateImport reports unmapped external athletes", async () => {
    const db = new FakeSqlClient();
    seedPlayer(db);
    const service = new GpsImportService(db);

    const report = await service.validateImport(CLUB, {
      source: "gps_tracker",
      rows: [metricRow],
    });

    assert.equal(report.totalRows, 1);
    assert.equal(report.importableRows, 0);
    assert.deepEqual(report.unmappedAthletes, ["ext-athlete-1"]);
    assert.equal(report.errors.length, 1);
  });

  it("commitImport persists mappings and metric observations", async () => {
    const db = new FakeSqlClient();
    seedPlayer(db);
    const service = new GpsImportService(db);

    const result = await service.commitImport(CLUB, "user-1", {
      source: "gps_tracker",
      filename: "session.csv",
      rows: [metricRow],
      mappings: { "ext-athlete-1": "player-1" },
    });

    assert.equal(result.imported, 1);
    assert.equal(result.skipped, 0);
    assert.equal(result.import.status, "processed");
    assert.equal(result.import.rowsImported, 1);
    assert.equal(db.tables.perf_metric_observations.length, 1);
    const obs = db.tables.perf_metric_observations[0]!;
    assert.equal(obs.player_id, "player-1");
    assert.equal(obs.metric_key, "total_distance");
    assert.equal(obs.metric_value, 8420.5);
    assert.equal(db.tables.perf_athlete_mappings.length, 1);
    assert.equal(
      db.tables.perf_athlete_mappings[0]!.external_athlete_id,
      "ext-athlete-1",
    );
  });

  it("commitImport rejects mappings to players outside the club", async () => {
    const db = new FakeSqlClient();
    seedPlayer(db);
    const service = new GpsImportService(db);

    const result = await service.commitImport(CLUB, "user-1", {
      source: "gps_tracker",
      rows: [metricRow],
      mappings: {
        "ext-athlete-1": "99999999-9999-9999-9999-999999999999",
      },
    });

    assert.equal(result.imported, 0);
    assert.equal(result.import.status, "failed");
    assert.ok(result.errors.length > 0);
    assert.equal(db.tables.perf_metric_observations.length, 0);
  });

  it("detects duplicate observations on re-import", async () => {
    const db = new FakeSqlClient();
    seedPlayer(db);
    const service = new GpsImportService(db);

    await service.commitImport(CLUB, "user-1", {
      source: "gps_tracker",
      rows: [metricRow],
      mappings: { "ext-athlete-1": "player-1" },
    });

    const second = await service.commitImport(CLUB, "user-1", {
      source: "gps_tracker",
      rows: [metricRow],
      mappings: { "ext-athlete-1": "player-1" },
    });

    assert.equal(second.imported, 0);
    assert.equal(db.tables.perf_metric_observations.length, 1);
    assert.ok(
      second.errors.some((e) => e.reason.includes("Already imported")),
    );
  });

  it("listMetrics returns persisted observations", async () => {
    const db = new FakeSqlClient();
    seedPlayer(db);
    const service = new GpsImportService(db);

    await service.commitImport(CLUB, "user-1", {
      source: "gps_tracker",
      rows: [metricRow],
      mappings: { "ext-athlete-1": "player-1" },
    });

    const list = await service.listMetrics(CLUB, {
      playerId: "player-1",
      metricKey: "total_distance",
    });
    assert.equal(list.data.length, 1);
    assert.equal(list.data[0]!.metricValue, 8420.5);

    const agg = await service.aggregateMetric(CLUB, {
      playerId: "player-1",
      metricKey: "total_distance",
    });
    assert.equal(agg.total, 8420.5);
    assert.equal(agg.sessions, 1);
  });
});
