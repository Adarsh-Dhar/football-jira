import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CheckInsService } from "../../services/check-ins.service.ts";
import { WELF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedCheckIns(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "check_ins-1",
    club_id: CLUB,
    player_id: null,
    scheduled_at: null,
    status: "scheduled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("welf_check_ins", [row]);
  return row;
}

describe("CheckInsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new CheckInsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      scheduledAt: "test-scheduledAt",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "scheduled");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "welf.check_ins.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedCheckIns(db);
    const service = new CheckInsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new CheckInsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedCheckIns(db, { status: "completed" });
    const service = new CheckInsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "check_ins-1", {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === WELF_ERROR_CODES.CHECK_INS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedCheckIns(db, { status: "scheduled" });
    const service = new CheckInsService(db);

    const record = await service.update(CLUB, "user-1", "check_ins-1", {
      status: "completed",
    });

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "welf.check_ins.completed"),
    );
  });
});
