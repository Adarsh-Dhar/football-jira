import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AppealsService } from "../../services/appeals.service.ts";
import { DISC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAppeals(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "appeals-1",
    club_id: CLUB,
    sanction_id: null,
    grounds: null,
    status: "submitted",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("disc_appeals", [row]);
  return row;
}

describe("AppealsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AppealsService(db);

    const record = await service.create(CLUB, "user-1", {
      sanctionId: "test-sanctionId",
      grounds: "test-grounds",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "submitted");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "disc.appeals.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAppeals(db);
    const service = new AppealsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AppealsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a submitted event", async () => {
    const db = new FakeSqlClient();
    seedAppeals(db, { status: "under_review" });
    const service = new AppealsService(db);

    const record = await service.approve(CLUB, "user-1", "appeals-1");

    assert.equal(record.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "disc.appeals.submitted"),
    );
  });

  it("Reject emits a submitted event", async () => {
    const db = new FakeSqlClient();
    seedAppeals(db, { status: "under_review" });
    const service = new AppealsService(db);

    const record = await service.reject(CLUB, "user-1", "appeals-1");

    assert.equal(record.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "disc.appeals.submitted"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAppeals(db, { status: "overturned" });
    const service = new AppealsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "appeals-1", {
          status: "overturned",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === DISC_ERROR_CODES.APPEALS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAppeals(db, { status: "submitted" });
    const service = new AppealsService(db);

    const record = await service.update(CLUB, "user-1", "appeals-1", {
      status: "under_review",
    });

    assert.equal(record.status, "under_review");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "disc.appeals.under_review"),
    );
  });
});
