import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FamilySupportService } from "../../services/family-support.service.ts";
import { WELF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFamilySupport(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "family_support-1",
    club_id: CLUB,
    player_id: null,
    support_type: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("welf_family_support", [row]);
  return row;
}

describe("FamilySupportService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new FamilySupportService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      supportType: "test-supportType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "welf.family_support.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedFamilySupport(db);
    const service = new FamilySupportService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new FamilySupportService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedFamilySupport(db, { status: "done" });
    const service = new FamilySupportService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "family_support-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === WELF_ERROR_CODES.FAMILY_SUPPORT_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedFamilySupport(db, { status: "requested" });
    const service = new FamilySupportService(db);

    const record = await service.update(CLUB, "user-1", "family_support-1", {
      status: "in_progress",
    });

    assert.equal(record.status, "in_progress");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "welf.family_support.in_progress"),
    );
  });
});
