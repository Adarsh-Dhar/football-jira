import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MediaAppearancesService } from "../../services/media-appearances.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMediaAppearances(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "media_appearances-1",
    club_id: CLUB,
    player_id: null,
    title: null,
    starts_at: null,
    status: "scheduled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_media_appearances", [row]);
  return row;
}

describe("MediaAppearancesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MediaAppearancesService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "scheduled");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.media_appearances.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMediaAppearances(db);
    const service = new MediaAppearancesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MediaAppearancesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMediaAppearances(db, { status: "cancelled" });
    const service = new MediaAppearancesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "media_appearances-1", {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.MEDIA_APPEARANCES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMediaAppearances(db, { status: "scheduled" });
    const service = new MediaAppearancesService(db);

    const record = await service.update(CLUB, "user-1", "media_appearances-1", {
      status: "attended",
    });

    assert.equal(record.status, "attended");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.media_appearances.attended"),
    );
  });
});
