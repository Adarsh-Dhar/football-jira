import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { InjuryService } from "../../services/injury.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedInjury(db: FakeSqlClient, overrides: Record<string, unknown> = {}) {
  db.seed("injury_injuries", [
    {
      id: "inj-1",
      club_id: CLUB,
      player_id: "player-1",
      occurred_on: "2026-01-10",
      location: "Training pitch",
      classification_ref: null,
      status: "reported",
      created_at: "2026-01-10T00:00:00.000Z",
      updated_at: "2026-01-10T00:00:00.000Z",
      ...overrides,
    },
  ]);
}

describe("InjuryService", () => {
  it("creates a reported injury and emits an outbox event", async () => {
    const db = new FakeSqlClient();
    const service = new InjuryService(db);

    const injury = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      occurredOn: "2026-02-01",
      location: "Match",
    });

    assert.equal(injury.status, "reported");
    assert.equal(injury.playerId, "player-1");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.injury.created"),
    );
  });

  it("walks reported -> assessing -> rehabilitating", async () => {
    const db = new FakeSqlClient();
    seedInjury(db);
    const service = new InjuryService(db);

    const assessing = await service.update(CLUB, "user-1", "inj-1", {
      status: "assessing",
    });
    assert.equal(assessing.status, "assessing");

    const rehab = await service.update(CLUB, "user-1", "inj-1", {
      status: "rehabilitating",
    });
    assert.equal(rehab.status, "rehabilitating");
  });

  it("rejects invalid transitions and terminal-state edits", async () => {
    const db = new FakeSqlClient();
    seedInjury(db);
    const service = new InjuryService(db);

    await service.update(CLUB, "user-1", "inj-1", {
      status: "assessing",
    });
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "inj-1", {
          status: "reported",
        }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.INJURY_INVALID_TRANSITION,

    );

    db.tables.injury_injuries[0]!.status = "recovered";
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "inj-1", {
          location: "Changed",
        }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.INJURY_INVALID_TRANSITION,

    );
  });

  it("returns not-found for unknown injuries", async () => {
    const db = new FakeSqlClient();
    const service = new InjuryService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.INJURY_NOT_FOUND,

    );
  });
});
