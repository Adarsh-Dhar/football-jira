import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DisciplinaryCasesService } from "../../services/disciplinary-cases.service.ts";
import { HR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDisciplinaryCases(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "disciplinary_cases-1",
    club_id: CLUB,
    staff_id: null,
    summary: null,
    opened_on: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("hr_disciplinary_cases", [row]);
  return row;
}

describe("DisciplinaryCasesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DisciplinaryCasesService(db);

    const record = await service.create(CLUB, "user-1", {
      staffId: "test-staffId",
      summary: "test-summary",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "hr.disciplinary_cases.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDisciplinaryCases(db);
    const service = new DisciplinaryCasesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DisciplinaryCasesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDisciplinaryCases(db, { status: "closed" });
    const service = new DisciplinaryCasesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "disciplinary_cases-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === HR_ERROR_CODES.DISCIPLINARY_CASES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDisciplinaryCases(db, { status: "open" });
    const service = new DisciplinaryCasesService(db);

    const record = await service.update(CLUB, "user-1", "disciplinary_cases-1", {
      status: "hearing",
    });

    assert.equal(record.status, "hearing");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "hr.disciplinary_cases.hearing"),
    );
  });
});
