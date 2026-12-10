import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { HousingSupportService } from "../../services/housing-support.service.ts";
import { ACCOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedHousingSupport(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "housing_support-1",
    club_id: CLUB,
    case_id: null,
    description: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("accom_housing_support", [row]);
  return row;
}

describe("HousingSupportService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new HousingSupportService(db);

    const record = await service.create(CLUB, "user-1", {
      caseId: "test-caseId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "accom.housing_support.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedHousingSupport(db);
    const service = new HousingSupportService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new HousingSupportService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedHousingSupport(db, { status: "done" });
    const service = new HousingSupportService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "housing_support-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ACCOM_ERROR_CODES.HOUSING_SUPPORT_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedHousingSupport(db, { status: "open" });
    const service = new HousingSupportService(db);

    const record = await service.update(CLUB, "user-1", "housing_support-1", {
      status: "done",
    });

    assert.equal(record.status, "done");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.housing_support.done"),
    );
  });
});
