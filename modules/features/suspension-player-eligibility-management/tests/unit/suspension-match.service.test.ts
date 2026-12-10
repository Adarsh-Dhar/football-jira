import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SuspensionMatchService } from "../../services/suspension-match.service.ts";
import { SuspensionService } from "../../services/suspension.service.ts";
import { ELIG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

async function seedSuspension(
  db: FakeSqlClient,
  matchesBanned = 1,
) {
  const service = new SuspensionService(db);
  const suspension = await service.create(CLUB, "user-1", {
    playerId: "player-1",
    competition: "league",
    reason: "test",
    matchesBanned,
  });
  await service.update(CLUB, "user-1", suspension.id, {
    status: "active",
  });
  return suspension;
}

describe("SuspensionMatchService", () => {
  it("creates a calendar entry and emits created", async () => {
    const db = new FakeSqlClient();
    const suspension = await seedSuspension(db);
    const service = new SuspensionMatchService(db);

    const match = await service.create(CLUB, "user-1", {
      suspensionId: suspension.id,
      fixtureId: "fixture-1",
    });

    assert.equal(match.suspensionId, suspension.id);
    assert.equal(match.served, false);
    assert.equal(
      db.outboxEvents().at(-1)!.event_type,
      "elig.suspension_match.created",
    );
  });

  it("completes the suspension once enough matches are served", async () => {
    const db = new FakeSqlClient();
    const suspension = await seedSuspension(db, 1);
    const service = new SuspensionMatchService(db);

    await service.create(CLUB, "user-1", {
      suspensionId: suspension.id,
      fixtureId: "fixture-1",
      served: true,
    });

    const suspensions = new SuspensionService(db);
    const updated = await suspensions.get(CLUB, suspension.id);
    assert.equal(updated.status, "served");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("elig.suspension_match.served"));
    assert.ok(eventTypes.includes("elig.suspension.served"));
  });

  it("rejects duplicate fixture entries for a suspension", async () => {
    const db = new FakeSqlClient();
    const suspension = await seedSuspension(db);
    const service = new SuspensionMatchService(db);

    await service.create(CLUB, "user-1", {
      suspensionId: suspension.id,
      fixtureId: "fixture-1",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          suspensionId: suspension.id,
          fixtureId: "fixture-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.VALIDATION_ERROR,
    );
  });

  it("rejects entries against unknown suspensions", async () => {
    const db = new FakeSqlClient();
    const service = new SuspensionMatchService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          suspensionId: "missing",
          fixtureId: "fixture-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.SUSPENSION_NOT_FOUND,
    );
  });
});
