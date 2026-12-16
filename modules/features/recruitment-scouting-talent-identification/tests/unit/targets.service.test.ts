import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TargetsService } from "../../services/targets.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTargets(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "targets-1",
    club_id: CLUB,
    title: null,
    position: null,
    current_club: null,
    provider_ref: null,
    status: "discovered",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_targets", [row]);
  return row;
}

describe("TargetsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TargetsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "discovered");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.targets.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTargets(db);
    const service = new TargetsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { status: "rejected" });
    const service = new TargetsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "targets-1", {
          status: "discovered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.TARGETS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { status: "discovered" });
    const service = new TargetsService(db);

    const record = await service.update(CLUB, "user-1", "targets-1", {
      status: "monitoring",
    });

    assert.equal(record.status, "monitoring");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.targets.monitoring"),
    );
  });
});

describe("TargetsService.linkPlayer", () => {
  const PLAYER = "player-1";

  function seedSignedTarget(db: FakeSqlClient) {
    return seedTargets(db, { status: "signed" });
  }

  function seedPlayer(db: FakeSqlClient, overrides = {}) {
    db.seed("squad_players", [
      { id: PLAYER, club_id: CLUB, status: "active", ...overrides },
    ]);
  }

  it("links a signed target to a squad player in the same club", async () => {
    const db = new FakeSqlClient();
    seedSignedTarget(db);
    seedPlayer(db);
    const service = new TargetsService(db);

    const record = await service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER);

    assert.equal(record.squadPlayerId, PLAYER);
    assert.equal(db.tables.recruit_targets[0]!.squad_player_id, PLAYER);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.targets.updated"),
    );
  });

  it("rejects linking a target that is not signed", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { status: "shortlisted" });
    seedPlayer(db);
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("rejects a squad player outside the club", async () => {
    const db = new FakeSqlClient();
    seedSignedTarget(db);
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("rejects a squad player already linked to another target", async () => {
    const db = new FakeSqlClient();
    seedSignedTarget(db);
    seedTargets(db, {
      id: "targets-2",
      status: "signed",
      squad_player_id: PLAYER,
    });
    seedPlayer(db);
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });
});
