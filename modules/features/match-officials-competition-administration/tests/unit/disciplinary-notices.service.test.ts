import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DisciplinaryNoticesService } from "../../services/disciplinary-notices.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDisciplinaryNotices(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "disciplinary_notices-1",
    club_id: CLUB,
    player_id: null,
    notice_ref: null,
    issued_on: null,
    status: "received",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_disciplinary_notices", [row]);
  return row;
}

describe("DisciplinaryNoticesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DisciplinaryNoticesService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      noticeRef: "test-noticeRef",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "received");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.disciplinary_notices.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDisciplinaryNotices(db);
    const service = new DisciplinaryNoticesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DisciplinaryNoticesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDisciplinaryNotices(db, { status: "closed" });
    const service = new DisciplinaryNoticesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "disciplinary_notices-1", {
          status: "received",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMP_ERROR_CODES.DISCIPLINARY_NOTICES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDisciplinaryNotices(db, { status: "received" });
    const service = new DisciplinaryNoticesService(db);

    const record = await service.update(CLUB, "user-1", "disciplinary_notices-1", {
      status: "acknowledged",
    });

    assert.equal(record.status, "acknowledged");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.disciplinary_notices.acknowledged"),
    );
  });
});
