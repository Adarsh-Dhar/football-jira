import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ReadinessChecklistsService } from "../../services/readiness-checklists.service.ts";
import { KIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedReadinessChecklists(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "readiness_checklists-1",
    club_id: CLUB,
    fixture_id: null,
    title: null,
    items: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("kit_readiness_checklists", [row]);
  return row;
}

describe("ReadinessChecklistsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ReadinessChecklistsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "kit.readiness_checklists.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedReadinessChecklists(db);
    const service = new ReadinessChecklistsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ReadinessChecklistsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedReadinessChecklists(db, { status: "complete" });
    const service = new ReadinessChecklistsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "readiness_checklists-1", {
          status: "complete",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === KIT_ERROR_CODES.READINESS_CHECKLISTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedReadinessChecklists(db, { status: "open" });
    const service = new ReadinessChecklistsService(db);

    const record = await service.update(CLUB, "user-1", "readiness_checklists-1", {
      status: "complete",
    });

    assert.equal(record.status, "complete");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.readiness_checklists.complete"),
    );
  });
});
