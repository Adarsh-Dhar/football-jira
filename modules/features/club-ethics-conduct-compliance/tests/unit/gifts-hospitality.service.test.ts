import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GiftsHospitalityService } from "../../services/gifts-hospitality.service.ts";
import { ETHICS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedGiftsHospitality(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "gifts_hospitality-1",
    club_id: CLUB,
    giver: null,
    recipient_id: null,
    value_estimate: null,
    description: null,
    status: "disclosed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ethics_gifts_hospitality", [row]);
  return row;
}

describe("GiftsHospitalityService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new GiftsHospitalityService(db);

    const record = await service.create(CLUB, "user-1", {
      giver: "test-giver",
      recipientId: "test-recipientId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "disclosed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ethics.gifts_hospitality.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedGiftsHospitality(db);
    const service = new GiftsHospitalityService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new GiftsHospitalityService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedGiftsHospitality(db, { status: "disclosed" });
    const service = new GiftsHospitalityService(db);

    const record = await service.approve(CLUB, "user-1", "gifts_hospitality-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.gifts_hospitality.approved"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedGiftsHospitality(db, { status: "disclosed" });
    const service = new GiftsHospitalityService(db);

    const record = await service.reject(CLUB, "user-1", "gifts_hospitality-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.gifts_hospitality.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedGiftsHospitality(db, { status: "rejected" });
    const service = new GiftsHospitalityService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "gifts_hospitality-1", {
          status: "disclosed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ETHICS_ERROR_CODES.GIFTS_HOSPITALITY_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedGiftsHospitality(db, { status: "disclosed" });
    const service = new GiftsHospitalityService(db);

    const record = await service.update(CLUB, "user-1", "gifts_hospitality-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.gifts_hospitality.approved"),
    );
  });
});
