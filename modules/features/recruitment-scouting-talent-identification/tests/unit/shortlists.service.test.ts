import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ShortlistsService } from "../../services/shortlists.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedShortlists(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "shortlists-1",
    club_id: CLUB,
    title: null,
    position: null,
    requirements: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_shortlists", [row]);
  return row;
}

describe("ShortlistsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ShortlistsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.shortlists.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedShortlists(db);
    const service = new ShortlistsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("filters shortlists by position", async () => {
    const db = new FakeSqlClient();
    seedShortlists(db, { id: "s-rw", position: "RW" });
    seedShortlists(db, { id: "s-cb", position: "CB" });
    const service = new ShortlistsService(db);

    const result = await service.list(CLUB, { position: "rw" });

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0]!.id, "s-rw");
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ShortlistsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedShortlists(db, { status: "closed" });
    const service = new ShortlistsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "shortlists-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.SHORTLISTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedShortlists(db, { status: "open" });
    const service = new ShortlistsService(db);

    const record = await service.update(CLUB, "user-1", "shortlists-1", {
      status: "closed",
    });

    assert.equal(record.status, "closed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.shortlists.closed"),
    );
  });
});
