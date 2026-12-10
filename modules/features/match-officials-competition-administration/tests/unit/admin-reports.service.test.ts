import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AdminReportsService } from "../../services/admin-reports.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAdminReports(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "admin_reports-1",
    club_id: CLUB,
    title: null,
    period_start: null,
    period_end: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_admin_reports", [row]);
  return row;
}

describe("AdminReportsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AdminReportsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.admin_reports.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAdminReports(db);
    const service = new AdminReportsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AdminReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAdminReports(db, { status: "generated" });
    const service = new AdminReportsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "admin_reports-1", {
          status: "generated",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMP_ERROR_CODES.ADMIN_REPORTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAdminReports(db, { status: "requested" });
    const service = new AdminReportsService(db);

    const record = await service.update(CLUB, "user-1", "admin_reports-1", {
      status: "generated",
    });

    assert.equal(record.status, "generated");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.admin_reports.generated"),
    );
  });
});
