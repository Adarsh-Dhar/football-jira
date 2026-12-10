import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SocialBudgetsService } from "../../services/social-budgets.service.ts";
import { CULTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSocialBudgets(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "social_budgets-1",
    club_id: CLUB,
    season: null,
    amount: null,
    currency: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("culture_social_budgets", [row]);
  return row;
}

describe("SocialBudgetsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SocialBudgetsService(db);

    const record = await service.create(CLUB, "user-1", {
      season: "test-season",
      amount: 1,
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "culture.social_budgets.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSocialBudgets(db);
    const service = new SocialBudgetsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SocialBudgetsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
