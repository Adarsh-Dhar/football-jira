import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { EscalationsService } from "../../services/escalations.service.ts";
import { COMMS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedEscalations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "escalations-1",
    club_id: CLUB,
    title: null,
    raised_by_id: null,
    owner_id: null,
    severity: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comms_escalations", [row]);
  return row;
}

describe("EscalationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new EscalationsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comms.escalations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedEscalations(db);
    const service = new EscalationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new EscalationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Resolve emits a resolved event", async () => {
    const db = new FakeSqlClient();
    seedEscalations(db, { status: "open" });
    const service = new EscalationsService(db);

    const record = await service.resolve(CLUB, "user-1", "escalations-1");

    assert.equal(record.status, "resolved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comms.escalations.resolved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedEscalations(db, { status: "resolved" });
    const service = new EscalationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "escalations-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMMS_ERROR_CODES.ESCALATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedEscalations(db, { status: "open" });
    const service = new EscalationsService(db);

    const record = await service.update(CLUB, "user-1", "escalations-1", {
      status: "acknowledged",
    });

    assert.equal(record.status, "acknowledged");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comms.escalations.acknowledged"),
    );
  });
});
