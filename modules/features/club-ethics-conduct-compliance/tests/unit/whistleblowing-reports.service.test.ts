import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { WhistleblowingReportsService } from "../../services/whistleblowing-reports.service.ts";
import { ETHICS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedWhistleblowingReports(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "whistleblowing_reports-1",
    club_id: CLUB,
    category: null,
    summary: null,
    received_at: null,
    status: "received",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ethics_whistleblowing_reports", [row]);
  return row;
}

describe("WhistleblowingReportsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new WhistleblowingReportsService(db);

    const record = await service.create(CLUB, "user-1", {
      category: "test-category",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "received");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ethics.whistleblowing_reports.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedWhistleblowingReports(db);
    const service = new WhistleblowingReportsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new WhistleblowingReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedWhistleblowingReports(db, { status: "closed" });
    const service = new WhistleblowingReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "whistleblowing_reports-1", {
          status: "received",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ETHICS_ERROR_CODES.WHISTLEBLOWING_REPORTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedWhistleblowingReports(db, { status: "received" });
    const service = new WhistleblowingReportsService(db);

    const record = await service.update(CLUB, "user-1", "whistleblowing_reports-1", {
      status: "triaged",
    });

    assert.equal(record.status, "triaged");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.whistleblowing_reports.triaged"),
    );
  });
});
