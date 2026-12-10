import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchOfficialsService } from "../../services/match-officials.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMatchOfficials(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "match_officials-1",
    club_id: CLUB,
    fixture_id: null,
    official_name: null,
    role: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_match_officials", [row]);
  return row;
}

describe("MatchOfficialsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MatchOfficialsService(db);

    const record = await service.create(CLUB, "user-1", {
      fixtureId: "test-fixtureId",
      officialName: "test-officialName",
      role: "test-role",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.match_officials.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMatchOfficials(db);
    const service = new MatchOfficialsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MatchOfficialsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
