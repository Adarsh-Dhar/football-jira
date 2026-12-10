import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RelocationCasesService } from "../../services/relocation-cases.service.ts";
import { ACCOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRelocationCases(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "relocation_cases-1",
    club_id: CLUB,
    person_id: null,
    person_type: null,
    arrival_on: null,
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("accom_relocation_cases", [row]);
  return row;
}

describe("RelocationCasesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RelocationCasesService(db);

    const record = await service.create(CLUB, "user-1", {
      personId: "test-personId",
      personType: "test-personType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "planned");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "accom.relocation_cases.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRelocationCases(db);
    const service = new RelocationCasesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RelocationCasesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRelocationCases(db, { status: "completed" });
    const service = new RelocationCasesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "relocation_cases-1", {
          status: "planned",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ACCOM_ERROR_CODES.RELOCATION_CASES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRelocationCases(db, { status: "planned" });
    const service = new RelocationCasesService(db);

    const record = await service.update(CLUB, "user-1", "relocation_cases-1", {
      status: "in_progress",
    });

    assert.equal(record.status, "in_progress");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.relocation_cases.in_progress"),
    );
  });
});
