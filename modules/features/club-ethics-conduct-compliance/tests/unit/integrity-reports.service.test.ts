import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { IntegrityReportsService } from "../../services/integrity-reports.service.ts";
import { ETHICS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedIntegrityReports(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "integrity_reports-1",
    club_id: CLUB,
    title: null,
    integrity_type: null,
    summary: null,
    reported_on: null,
    status: "reported",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ethics_integrity_reports", [row]);
  return row;
}

describe("IntegrityReportsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new IntegrityReportsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      integrityType: "test-integrityType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "reported");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ethics.integrity_reports.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedIntegrityReports(db);
    const service = new IntegrityReportsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new IntegrityReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedIntegrityReports(db, { status: "closed" });
    const service = new IntegrityReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "integrity_reports-1", {
          status: "reported",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ETHICS_ERROR_CODES.INTEGRITY_REPORTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedIntegrityReports(db, { status: "reported" });
    const service = new IntegrityReportsService(db);

    const record = await service.update(CLUB, "user-1", "integrity_reports-1", {
      status: "reviewing",
    });

    assert.equal(record.status, "reviewing");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.integrity_reports.reviewing"),
    );
  });
});
