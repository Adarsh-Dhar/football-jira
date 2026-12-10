import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SuspensionService } from "../../services/suspension.service.ts";
import { ELIG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("SuspensionService", () => {
  it("creates a pending suspension and emits created", async () => {
    const db = new FakeSqlClient();
    const service = new SuspensionService(db);

    const suspension = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      competition: "league",
      reason: "Five yellows accumulated",
      matchesBanned: 1,
    });

    assert.equal(suspension.status, "pending");
    assert.equal(suspension.matchesBanned, 1);
    assert.equal(db.outboxEvents()[0]!.event_type, "elig.suspension.created");
  });

  it("rejects non-positive ban lengths", async () => {
    const db = new FakeSqlClient();
    const service = new SuspensionService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "player-1",
          competition: "league",
          reason: "bad",
          matchesBanned: 0,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.VALIDATION_ERROR,
    );
  });

  it("walks the pending -> active -> served lifecycle", async () => {
    const db = new FakeSqlClient();
    const service = new SuspensionService(db);

    const suspension = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      competition: "league",
      reason: "Red card dismissal",
      matchesBanned: 2,
    });

    const active = await service.update(
      CLUB,
      "user-1",
      suspension.id,
      { status: "active" },
    );
    assert.equal(active.status, "active");

    const served = await service.update(
      CLUB,
      "user-1",
      suspension.id,
      { status: "served" },
    );
    assert.equal(served.status, "served");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("elig.suspension.activated"));
    assert.ok(eventTypes.includes("elig.suspension.served"));
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    const service = new SuspensionService(db);

    const suspension = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      competition: "league",
      reason: "test",
      matchesBanned: 1,
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", suspension.id, {
          status: "served",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.SUSPENSION_INVALID_TRANSITION,
    );
  });
});
