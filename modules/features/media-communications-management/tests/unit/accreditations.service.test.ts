import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AccreditationsService } from "../../services/accreditations.service.ts";
import { MEDIA_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAccreditations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "accreditations-1",
    club_id: CLUB,
    title: null,
    outlet: null,
    fixture_id: null,
    applicant: null,
    status: "applied",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("media_accreditations", [row]);
  return row;
}

describe("AccreditationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AccreditationsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "applied");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "media.accreditations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAccreditations(db);
    const service = new AccreditationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AccreditationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedAccreditations(db, { status: "applied" });
    const service = new AccreditationsService(db);

    const record = await service.approve(CLUB, "user-1", "accreditations-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "media.accreditations.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAccreditations(db, { status: "declined" });
    const service = new AccreditationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "accreditations-1", {
          status: "declined",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MEDIA_ERROR_CODES.ACCREDITATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAccreditations(db, { status: "applied" });
    const service = new AccreditationsService(db);

    const record = await service.update(CLUB, "user-1", "accreditations-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "media.accreditations.approved"),
    );
  });
});
