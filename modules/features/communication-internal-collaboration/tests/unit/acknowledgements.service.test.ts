import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AcknowledgementsService } from "../../services/acknowledgements.service.ts";
import { COMMS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAcknowledgements(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "acknowledgements-1",
    club_id: CLUB,
    title: null,
    subject_id: null,
    user_id: null,
    acknowledged_at: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comms_acknowledgements", [row]);
  return row;
}

describe("AcknowledgementsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AcknowledgementsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comms.acknowledgements.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAcknowledgements(db);
    const service = new AcknowledgementsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AcknowledgementsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Acknowledge emits a acknowledged event", async () => {
    const db = new FakeSqlClient();
    seedAcknowledgements(db, { status: "pending" });
    const service = new AcknowledgementsService(db);

    const record = await service.acknowledge(CLUB, "user-1", "acknowledgements-1");

    assert.equal(record.status, "acknowledged");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comms.acknowledgements.acknowledged"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAcknowledgements(db, { status: "acknowledged" });
    const service = new AcknowledgementsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "acknowledgements-1", {
          status: "acknowledged",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMMS_ERROR_CODES.ACKNOWLEDGEMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAcknowledgements(db, { status: "pending" });
    const service = new AcknowledgementsService(db);

    const record = await service.update(CLUB, "user-1", "acknowledgements-1", {
      status: "acknowledged",
    });

    assert.equal(record.status, "acknowledged");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comms.acknowledgements.acknowledged"),
    );
  });
});
