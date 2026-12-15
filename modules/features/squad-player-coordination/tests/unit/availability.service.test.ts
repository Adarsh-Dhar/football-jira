import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SquadAvailabilityService } from "../../services/availability.service.ts";
import { SquadPlayerService } from "../../services/player.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("SquadAvailabilityService", () => {
  it("records availability and supersedes the previous current record", async () => {
    const db = new FakeSqlClient();
    const service = new SquadAvailabilityService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Availability Player",
    });

    const first = await service.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "available",
      sourceModule: "manual",
      effectiveFrom: "2026-01-01",
    });
    assert.equal(first.status, "current");

    const second = await service.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "unavailable",
      sourceModule: "manual",
      effectiveFrom: "2026-02-01",
    });
    assert.equal(second.status, "current");

    const previous = db.tables.squad_availability.find(
      (r) => r.id === first.id,
    );
    assert.equal(previous?.status, "superseded");

    const types = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(types.includes("squad.availability.recorded"));
    assert.ok(types.includes("squad.availability.superseded"));
  });

  it("keeps independent sources current so one cannot overwrite another", async () => {
    const db = new FakeSqlClient();
    const service = new SquadAvailabilityService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Two Restrictions",
    });

    const suspension = await service.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "unavailable",
      sourceModule: "suspension",
    });
    // The injury is later cleared: only the injury source changes.
    await service.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "unavailable",
      sourceModule: "injury",
    });
    await service.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "available",
      sourceModule: "injury",
    });

    const current = db.tables.squad_availability.filter(
      (r) => r.player_id === player.id && r.status === "current",
    );
    assert.equal(current.length, 2);
    assert.ok(
      current.some(
        (r) => r.id === suspension.id && r.availability_status === "unavailable",
      ),
      "the active suspension must survive an injury clearance",
    );
  });

  it("rejects updates to superseded records", async () => {
    const db = new FakeSqlClient();
    const service = new SquadAvailabilityService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Another Player",
    });

    const first = await service.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "available",
      sourceModule: "manual",
    });
    await service.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "restricted",
      sourceModule: "manual",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", first.id, {
          availabilityStatus: "available",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.AVAILABILITY_SUPERSEDED,
    );
  });

  it("rejects unknown availability signals", async () => {
    const db = new FakeSqlClient();
    const service = new SquadAvailabilityService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Signal Player",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: player.id,
          availabilityStatus: "maybe",
          sourceModule: "manual",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.VALIDATION_ERROR,
    );
  });
});
