import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { OppositionAnalysisService } from "../../services/opposition-analysis.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAnalysis(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "oa-1",
    club_id: CLUB,
    fixture_id: null,
    opponent: "Rivals FC",
    summary_ref: "analysis/rivals-2026",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_opposition_analyses", [row]);
  return row;
}

describe("OppositionAnalysisService", () => {
  it("creates an analysis and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new OppositionAnalysisService(db);

    const analysis = await service.create(CLUB, "user-1", {
      opponent: "Rivals FC",
      summaryRef: "analysis/rivals-2026",
    });

    assert.equal(analysis.opponent, "Rivals FC");
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(
      db.outboxEvents()[0]!.event_type,
      "tact.opposition_analysis.created",
    );
  });

  it("updates an analysis and emits an updated event", async () => {
    const db = new FakeSqlClient();
    seedAnalysis(db);
    const service = new OppositionAnalysisService(db);

    const updated = await service.update(CLUB, "user-1", "oa-1", {
      summaryRef: "analysis/rivals-2026-v2",
    });

    assert.equal(updated.summaryRef, "analysis/rivals-2026-v2");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "tact.opposition_analysis.updated"),
    );
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new OppositionAnalysisService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.OPPOSITION_ANALYSIS_NOT_FOUND,
    );
  });
});
