import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchSummaryService } from "../../services/match-summary.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("MatchSummaryService", () => {
  it("stores an authorised match performance summary reference", async () => {
    const db = new FakeSqlClient();
    const service = new MatchSummaryService(db);

    const summary = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-1",
      playerId: "player-1",
      summaryRef: "sports-science://summaries/abc123",
    });

    assert.equal(summary.fixtureId, "fixture-1");
    assert.equal(summary.summaryRef, "sports-science://summaries/abc123");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.match_summary.created"),
    );
  });

  it("updates the summary reference", async () => {
    const db = new FakeSqlClient();
    const service = new MatchSummaryService(db);

    const summary = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-1",
      playerId: "player-1",
    });
    const updated = await service.update(CLUB, "user-1", summary.id, {
      summaryRef: "sports-science://summaries/def456",
    });
    assert.equal(updated.summaryRef, "sports-science://summaries/def456");

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PERF_ERROR_CODES.MATCH_SUMMARY_NOT_FOUND,
    );
  });
});
