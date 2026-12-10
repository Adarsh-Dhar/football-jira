import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { ReportService } from "../../services/report.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("ReportService", () => {
  it("creates a report request and marks it generated", async () => {
    const db = new FakeSqlClient();
    const service = new ReportService(db);

    const report = await service.create(CLUB, "user-1", {
      title: "Q1 injury summary",
      periodStart: "2026-01-01",
      periodEnd: "2026-03-31",
    });
    assert.equal(report.status, "requested");

    const generated = await service.update(CLUB, "user-1", report.id, {
      status: "generated",
    });
    assert.equal(generated.status, "generated");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.report.generated"),
    );
  });

  it("rejects inverted report periods", async () => {
    const db = new FakeSqlClient();
    const service = new ReportService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          title: "Bad period",
          periodStart: "2026-03-31",
          periodEnd: "2026-01-01",
        }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.REPORT_PERIOD_INVALID,

    );
  });
});
