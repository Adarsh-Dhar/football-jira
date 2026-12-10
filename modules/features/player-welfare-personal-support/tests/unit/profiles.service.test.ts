import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ProfilesService } from "../../services/profiles.service.ts";
import { WELF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedProfiles(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "profiles-1",
    club_id: CLUB,
    player_id: null,
    support_summary: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("welf_profiles", [row]);
  return row;
}

describe("ProfilesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ProfilesService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "welf.profiles.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedProfiles(db);
    const service = new ProfilesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ProfilesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedProfiles(db, { status: "closed" });
    const service = new ProfilesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "profiles-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === WELF_ERROR_CODES.PROFILES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedProfiles(db, { status: "active" });
    const service = new ProfilesService(db);

    const record = await service.update(CLUB, "user-1", "profiles-1", {
      status: "closed",
    });

    assert.equal(record.status, "closed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "welf.profiles.closed"),
    );
  });
});
