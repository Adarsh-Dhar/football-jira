import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GpsImportService } from "../../services/gps-import.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const TARGET = "target-1";
const PLAYER = "player-1";

function seedTarget(db: FakeSqlClient, id = TARGET) {
  db.seed("recruit_targets", [
    { id, club_id: CLUB, title: "External winger", status: "discovered" },
  ]);
}

function seedPlayer(db: FakeSqlClient, id = PLAYER) {
  db.seed("squad_players", [
    { id, club_id: CLUB, full_name: "Squad Player", status: "active" },
  ]);
}

describe("GpsImportService athlete mappings - recruitment targets", () => {
  it("maps an external athlete id to a recruitment target", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    const service = new GpsImportService(db);

    const mapping = await service.upsertAthleteMapping(CLUB, {
      externalAthleteId: "gps-ext-1",
      targetId: TARGET,
    });
    assert.equal(mapping.targetId, TARGET);
    assert.equal(mapping.playerId, undefined);
  });

  it("rejects a mapping when the target is not in this club", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);
    await assert.rejects(
      () =>
        service.upsertAthleteMapping(CLUB, {
          externalAthleteId: "gps-ext-2",
          targetId: "target-other-club",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("not in this club"),
    );
  });

  it("rejects mappings that supply neither or both subjects", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);
    seedTarget(db);
    seedPlayer(db);
    await assert.rejects(
      () =>
        service.upsertAthleteMapping(CLUB, {
          externalAthleteId: "gps-ext-3",
        }),
      HttpError,
    );
    await assert.rejects(
      () =>
        service.upsertAthleteMapping(CLUB, {
          externalAthleteId: "gps-ext-4",
          playerId: PLAYER,
          targetId: TARGET,
        }),
      HttpError,
    );
  });

  it("commitImport routes target-mapped rows to target_id observations", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    const service = new GpsImportService(db);

    const result = await service.commitImport(CLUB, "user-1", {
      source: "catapult",
      targetMappings: { "gps-ext-9": TARGET },
      rows: [
        {
          externalAthleteId: "gps-ext-9",
          sessionDate: "2025-04-01",
          metricKey: "total_distance",
          metricValue: 7000,
          metricUnit: "m",
        },
      ],
    });

    assert.equal(result.imported, 1);
    const obs = db.tables.perf_metric_observations;
    assert.equal(obs.length, 1);
    assert.equal(obs[0]!.target_id, TARGET);
    assert.equal(obs[0]!.player_id, null);
  });

  it("commitImport rejects target mappings outside the club", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);
    const result = await service.commitImport(CLUB, "user-1", {
      source: "catapult",
      targetMappings: { "gps-ext-9": "target-other-club" },
      rows: [
        {
          externalAthleteId: "gps-ext-9",
          sessionDate: "2025-04-01",
          metricKey: "total_distance",
          metricValue: 7000,
        },
      ],
    });
    assert.equal(result.imported, 0);
    assert.ok(
      result.errors.some((e) => e.reason.includes("not in this club")),
    );
    assert.equal(db.tables.perf_metric_observations.length, 0);
  });

  it("listMetrics filters observations by targetId", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    const service = new GpsImportService(db);
    await service.commitImport(CLUB, "user-1", {
      source: "s",
      targetMappings: { "gps-ext-9": TARGET },
      rows: [
        {
          externalAthleteId: "gps-ext-9",
          sessionDate: "2025-04-01",
          metricKey: "total_distance",
          metricValue: 7000,
        },
      ],
    });
    const list = await service.listMetrics(CLUB, {
      targetId: TARGET,
      page: 1,
      pageSize: 50,
    });
    assert.equal(list.data.length, 1);
    assert.equal(list.data[0]!.targetId, TARGET);
    const empty = await service.listMetrics(CLUB, {
      targetId: "target-other",
      page: 1,
      pageSize: 50,
    });
    assert.equal(empty.data.length, 0);
  });
});
