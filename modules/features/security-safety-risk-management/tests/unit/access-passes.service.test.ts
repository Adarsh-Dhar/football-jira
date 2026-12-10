import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AccessPassesService } from "../../services/access-passes.service.ts";
import { SEC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAccessPasses(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "access_passes-1",
    club_id: CLUB,
    title: null,
    holder_id: null,
    area: null,
    valid_from_at: null,
    valid_to_at: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("sec_access_passes", [row]);
  return row;
}

describe("AccessPassesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AccessPassesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "sec.access_passes.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAccessPasses(db);
    const service = new AccessPassesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AccessPassesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedAccessPasses(db, { status: "requested" });
    const service = new AccessPassesService(db);

    const record = await service.approve(CLUB, "user-1", "access_passes-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sec.access_passes.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAccessPasses(db, { status: "revoked" });
    const service = new AccessPassesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "access_passes-1", {
          status: "revoked",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEC_ERROR_CODES.ACCESS_PASSES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAccessPasses(db, { status: "requested" });
    const service = new AccessPassesService(db);

    const record = await service.update(CLUB, "user-1", "access_passes-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sec.access_passes.approved"),
    );
  });
});
