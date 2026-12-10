import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DisruptionsService } from "../../services/disruptions.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDisruptions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "disruptions-1",
    club_id: CLUB,
    trip_id: null,
    description: null,
    reported_at: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_disruptions", [row]);
  return row;
}

describe("DisruptionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DisruptionsService(db);

    const record = await service.create(CLUB, "user-1", {
      tripId: "test-tripId",
      description: "test-description",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.disruptions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDisruptions(db);
    const service = new DisruptionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DisruptionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDisruptions(db, { status: "resolved" });
    const service = new DisruptionsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "disruptions-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.DISRUPTIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDisruptions(db, { status: "open" });
    const service = new DisruptionsService(db);

    const record = await service.update(CLUB, "user-1", "disruptions-1", {
      status: "mitigating",
    });

    assert.equal(record.status, "mitigating");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.disruptions.mitigating"),
    );
  });
});
